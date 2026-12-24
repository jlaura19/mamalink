import assert from "node:assert/strict";
import { clock } from "../lib/config.ts";
import { firestoreDb, getDb, localDb, useDb } from "../lib/db.ts";
import { seedDemo } from "../lib/seed.ts";
import { act, type Effect } from "../lib/service.ts";
import { handleSms } from "../lib/sms.ts";
import { handleUssd } from "../lib/ussd.ts";
import type { Collections } from "../lib/types.ts";
import { phoneId } from "../lib/crypto.ts";

export const HALIMA = "+254700000201";
export const OTIENO = "+254700000101";
export const KAMAU = "+254700000102";
export const JUMA = "+254700000104"; // not verified
export const id = phoneId;
process.env.FIRESTORE_PROJECT = `demo-test-${process.pid}`; // test files run side by side
let session = 0;
let time = Date.UTC(2026, 11, 28, 8);
clock.now = () => time;
export const wait = (ms: number) => { time += ms; };

/** With FIRESTORE_EMULATOR_HOST set, the same tests run against real Firestore transactions. */
export async function reset() {
  const db = process.env.FIRESTORE_EMULATOR_HOST ? await firestoreDb() : localDb();
  await db.clear();
  useDb(db);
  await seedDemo();
}
export const all = async <C extends keyof Collections>(col: C, order: keyof Collections[C] & string) =>
  (await getDb()).recent(col, order, 500);
export const texts = (effects: Effect[], to?: string) =>
  effects.flatMap((e) => (e.type === "sms" && (!to || e.to === to) ? [e.text] : []));

export async function dial(phone: string, answers: string, sessionId = `s${++session}`) {
  const r = await act((c) => handleUssd(c, { sessionId, phoneNumber: phone, text: answers }));
  assert.match(r.result, /^(CON|END) /);
  return { screen: r.result, effects: r.effects, sessionId };
}
export const sms = (from: string, text: string, messageId?: string) => act((c) => handleSms(c, { from, text, id: messageId }));
export const register = (phone = HALIMA, area = 1, lang = 1) => dial(phone, `${lang}*1*Halima*5*${area}*1`);
export const codeIn = (effects: Effect[], to = OTIENO) => /NDIO (\d{4})/.exec(texts(effects, to)[0])![1];
