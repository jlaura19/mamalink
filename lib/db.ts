import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { usingFirestore } from "./config.ts";
import type { Collections } from "./types.ts";

type Col = keyof Collections;
type Row = { id: string };

/** Writes are held back until the end, so the same code is valid in a Firestore transaction. */
export class Tx {
  private writes = new Map<string, { col: Col; id: string; data: Row }>();
  private reader: Reader;
  constructor(reader: Reader) { this.reader = reader; }

  async get<C extends Col>(col: C, id: string): Promise<Collections[C] | undefined> {
    const own = this.writes.get(`${col}/${id}`);
    return structuredClone(own ? own.data : await this.reader.get(col, id)) as Collections[C] | undefined;
  }
  async find<C extends Col>(col: C, field: keyof Collections[C] & string, value: unknown): Promise<Collections[C][]> {
    const rows = new Map((await this.reader.find(col, field, value)).map((r) => [r.id, r]));
    for (const w of this.writes.values()) {
      if (w.col !== col) continue;
      if ((w.data as unknown as Record<string, unknown>)[field] === value) rows.set(w.id, w.data);
      else rows.delete(w.id);
    }
    return structuredClone([...rows.values()]) as unknown as Collections[C][];
  }
  set<C extends Col>(col: C, data: Collections[C]): void {
    this.writes.set(`${col}/${data.id}`, { col, id: data.id, data: structuredClone(data) });
  }
  pending() { return [...this.writes.values()]; }
}
interface Reader {
  get(col: Col, id: string): Promise<Row | undefined>;
  find(col: Col, field: string, value: unknown): Promise<Row[]>;
}
export interface Db {
  tx<T>(fn: (t: Tx) => Promise<T>): Promise<T>;
  recent<C extends Col>(col: C, orderBy: keyof Collections[C] & string, limit: number): Promise<Collections[C][]>;
  clear(): Promise<void>;
}

/** One JSON file (or memory only). For local demos and tests, not for hosting. */
export function localDb(file?: string): Db {
  let data: Record<string, Record<string, Row>> = {};
  if (file) {
    let text = "";
    try { text = readFileSync(file, "utf8"); } catch { /* first run */ }
    if (text) data = JSON.parse(text);
  }
  const save = () => {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(data));
  };
  const reader: Reader = {
    get: async (col, id) => data[col]?.[id],
    find: async (col, field, value) =>
      Object.values(data[col] ?? {}).filter((r) => (r as unknown as Record<string, unknown>)[field] === value),
  };
  let queue: Promise<unknown> = Promise.resolve();
  const locked = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn);
    queue = run.catch(() => undefined);
    return run;
  };
  return {
    tx: (fn) => locked(async () => {
      const t = new Tx(reader);
      const result = await fn(t);
      const writes = t.pending();
      for (const w of writes) (data[w.col] ??= {})[w.id] = w.data;
      if (writes.length) save();
      return result;
    }),
    recent: async (col, orderBy, limit) =>
      (structuredClone(Object.values(data[col] ?? {})) as unknown as Collections[typeof col][])
        .sort((a, b) => Number(b[orderBy]) - Number(a[orderBy])).slice(0, limit),
    clear: () => locked(async () => { data = {}; save(); }),
  };
}

const ALL: Col[] = ["mothers", "pregnancies", "symptomReports", "alerts", "vouchers", "chps", "drivers", "messages", "notes", "auditLog"];

export async function firestoreDb(): Promise<Db> {
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  let app = getApps()[0];
  if (!app) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (raw) {
      const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      app = initializeApp({ credential: cert(JSON.parse(json)) });
    } else {
      app = initializeApp({ projectId: process.env.FIRESTORE_PROJECT ?? "demo-mamalink" }); // emulator only
    }
    getFirestore(app).settings({ ignoreUndefinedProperties: true });
  }
  const fs = getFirestore(app);
  return {
    tx: (fn) => fs.runTransaction(async (ft) => {
      const t = new Tx({
        get: async (col, id) => (await ft.get(fs.collection(col).doc(id))).data() as Row | undefined,
        find: async (col, field, value) =>
          (await ft.get(fs.collection(col).where(field, "==", value))).docs.map((d) => d.data() as Row),
      });
      const result = await fn(t);
      for (const w of t.pending()) ft.set(fs.collection(w.col).doc(w.id), w.data);
      return result;
    }),
    recent: async (col, orderBy, limit) =>
      (await fs.collection(col).orderBy(orderBy, "desc").limit(limit).get())
        .docs.map((d) => d.data() as Collections[typeof col]),
    clear: async () => { for (const col of ALL) await fs.recursiveDelete(fs.collection(col)); },
  };
}

// Next.js may load this module more than once in a process; the store must stay single.
const shared = globalThis as unknown as { mamalinkDb?: Promise<Db> };
export function getDb(): Promise<Db> {
  if (!shared.mamalinkDb) {
    if (!usingFirestore() && process.env.VERCEL) {
      return Promise.reject(new Error("FIREBASE_SERVICE_ACCOUNT must be set when hosted"));
    }
    const opening = usingFirestore()
      ? firestoreDb()
      : Promise.resolve().then(() => localDb(process.env.LOCAL_DB_FILE || join(process.cwd(), ".data", "db.json")));
    shared.mamalinkDb = opening;
    opening.catch(() => { shared.mamalinkDb = undefined; });
  }
  return shared.mamalinkDb;
}
/** Tests swap in a memory store. */
export const useDb = (db: Db) => { shared.mamalinkDb = Promise.resolve(db); };
