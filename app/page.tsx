"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChpAction, MotherDetail, WorklistRow } from "../lib/service.ts";

type Risk = WorklistRow["risk"];
interface Saved {
  chp: { id: string; name: string };
  mothers: WorklistRow[];
  details: Record<string, MotherDetail>;
  syncedAt: number;
}
const DATA_KEY = "mamalink-data";
const QUEUE_KEY = "mamalink-queue";
const RISK_NAME: Record<Risk, string> = { RED: "Red", AMBER: "Amber", GREEN: "Green" };

function load<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
const store = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is full or blocked */ }
};
const time = (at: number) => new Date(at).toLocaleString("en-KE", {
  timeZone: "Africa/Nairobi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});
function ago(at: number, now: number) {
  const min = Math.max(0, Math.round((now - at) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  return min < 1440 ? `${Math.round(min / 60)} h ago` : `${Math.round(min / 1440)} d ago`;
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function Page() {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Saved | null>(null);
  const [queue, setQueue] = useState<ChpAction[]>([]);
  const [online, setOnline] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showTrip, setShowTrip] = useState(false);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(0);
  const busy = useRef(false);
  const queueRef = useRef<ChpAction[]>([]);
  const openRef = useRef<string | null>(null);

  const saveQueue = useCallback((next: ChpAction[]) => {
    queueRef.current = next;
    setQueue(next);
    store(QUEUE_KEY, next);
  }, []);
  const signedOut = useCallback(() => {
    localStorage.removeItem(DATA_KEY);
    setData(null);
    openRef.current = null;
    setOpenId(null);
  }, []);

  /** Sends queued actions first, then loads the latest list. */
  const sync = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      while (queueRef.current.length) {
        const next = queueRef.current[0];
        const res = await fetch("/api/actions", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next),
        });
        if (res.status === 401) { signedOut(); return; }
        if (res.status >= 500) throw new Error("server");
        if (!res.ok) setMessage((await res.json() as { message?: string }).message ?? "That change was not accepted");
        saveQueue(queueRef.current.filter((a) => a.id !== next.id));
      }
      const id = openRef.current;
      const [list, one] = await Promise.all([fetch("/api/worklist"), id ? fetch(`/api/mothers/${id}`) : null]);
      if (list.status === 401) { signedOut(); return; }
      if (!list.ok) throw new Error("server");
      const fresh = await list.json() as Pick<Saved, "chp" | "mothers">;
      const detail = one?.ok ? await one.json() as MotherDetail : null;
      setData((old) => {
        const known = old?.chp.id === fresh.chp.id ? old.details : {};
        const details = Object.fromEntries(fresh.mothers.flatMap((m) => {
          const d = detail?.id === m.id ? detail : known[m.id];
          return d ? [[m.id, d]] : [];
        }));
        const next = { ...fresh, details, syncedAt: Date.now() };
        store(DATA_KEY, next);
        return next;
      });
      setOnline(true);
    } catch {
      setOnline(false);
    } finally {
      busy.current = false;
      setNow(Date.now());
    }
  }, [saveQueue, signedOut]);

  useEffect(() => {
    // Saved data exists only in the browser, so it is read after the first render.
    const saved = load<Saved>(DATA_KEY);
    const waiting = load<ChpAction[]>(QUEUE_KEY) ?? [];
    queueRef.current = waiting;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQueue(waiting);
    setData(saved);
    setNow(Date.now());
    setReady(true);
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => undefined);
  }, []);

  const chpId = data?.chp.id;
  useEffect(() => {
    if (!chpId) return;
    const tick = () => { if (document.visibilityState === "visible") void sync(); };
    const lost = () => setOnline(false);
    tick();
    const timer = setInterval(tick, 5000);
    window.addEventListener("online", tick);
    window.addEventListener("offline", lost);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", tick);
      window.removeEventListener("offline", lost);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [chpId, sync]);

  const act = (type: ChpAction["type"], motherId: string, text?: string) => {
    setMessage("");
    saveQueue([...queueRef.current, { id: crypto.randomUUID(), type, motherId, text, at: Date.now() }]);
    void sync();
  };
  const open = (m: WorklistRow) => {
    openRef.current = m.id;
    setOpenId(m.id);
    setShowTrip(false);
    if (m.isNew) act("seen", m.id); else void sync();
  };
  const back = () => { openRef.current = null; setOpenId(null); setMessage(""); };
  const signOut = async () => {
    if (queueRef.current.length && !window.confirm("Some changes are not synced yet and will be lost. Sign out?")) return;
    try { await fetch("/api/logout", { method: "POST" }); } catch {
      setMessage("Connect to the internet to sign out.");
      return;
    }
    saveQueue([]);
    signedOut();
  };

  if (!ready) return <main className="phone-screen"><p className="screen-label">Loading</p></main>;
  if (!data) {
    return <Login onDone={(chp) => {
      // Changes queued by one CHP must never be sent as another.
      if (load<string>("mamalink-owner") !== chp.id) saveQueue([]);
      store("mamalink-owner", chp.id);
      setData({ chp, mothers: [], details: {}, syncedAt: 0 });
    }} />;
  }

  const row = data.mothers.find((m) => m.id === openId);
  const offlineBox = !online && (
    <div className="offline-warning" role="status">
      <strong>You&apos;re offline</strong>
      <p>Notes and visits are saved on this phone and will sync when you reconnect. New alerts can&apos;t arrive here, but every RED case is also sent to you by SMS.
        {data.syncedAt > 0 && ` Last synced ${ago(data.syncedAt, now)}.`}</p>
    </div>
  );
  if (row) {
    const detail = data.details[row.id];
    const waiting = queue.filter((a) => a.motherId === row.id && a.type !== "seen");
    if (showTrip && detail?.trip) {
      return <Trip name={row.name} trip={detail.trip} online={online} onBack={() => setShowTrip(false)}
        onArrived={() => { act("arrived", row.id); setShowTrip(false); }} notice={offlineBox} />;
    }
    return <Detail key={row.id} row={row} detail={detail} waiting={waiting} online={online} notice={offlineBox} message={message}
      onBack={back} onAct={(type, text) => act(type, row.id, text)} onTrip={() => setShowTrip(true)} />;
  }
  return <Worklist data={data} queue={queue} online={online} now={now} notice={offlineBox} message={message} onOpen={open} onSignOut={signOut} />;
}

function Login({ onDone }: { onDone: (chp: Saved["chp"]) => void }) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const submit = async (form: FormData) => {
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: form.get("phone"), pin: form.get("pin") }),
      });
      const body = await res.json() as Saved["chp"] & { message?: string };
      if (res.ok) onDone(body); else setError(body.message ?? "Sign-in failed. Try again.");
    } catch {
      setError("No connection. Connect to the internet to sign in.");
    }
    setSending(false);
  };
  return (
    <main className="phone-screen">
      <section className="app-card login-card">
        <div>
          <h1>MamaLink for CHPs</h1>
          <p className="subtitle">Sign in to see your mothers</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
          <label className="field">Phone number<input name="phone" type="tel" autoComplete="username" required /></label>
          <label className="field">PIN<input name="pin" type="password" inputMode="numeric" autoComplete="current-password" required /></label>
          {error && <p className="error-text" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={sending}>{sending ? "Signing in" : "Sign in"}</button>
        </form>
        <p className="sync-line">Prototype with fictional data. Not for real patients.</p>
      </section>
    </main>
  );
}

function Worklist({ data, queue, online, now, notice, message, onOpen, onSignOut }: {
  data: Saved; queue: ChpAction[]; online: boolean; now: number; notice: React.ReactNode; message: string;
  onOpen: (m: WorklistRow) => void; onSignOut: () => void;
}) {
  const [filter, setFilter] = useState<"ALL" | Risk>("ALL");
  const count = (r: "ALL" | Risk) => data.mothers.filter((m) => r === "ALL" || m.risk === r).length;
  const alerts = data.mothers.filter((m) => m.risk === "RED" && m.isNew);
  const shown = data.mothers.filter((m) => filter === "ALL" || m.risk === filter);
  return (
    <main className="phone-screen">
      <section className="app-card worklist-card">
        <header className="worklist-header">
          <div>
            <h1>Your mothers</h1>
            <p>{data.chp.name}</p>
          </div>
          <span className={online ? "sync-status" : "offline-badge"}>
            <span className={online ? "online-dot" : "offline-dot"} />
            {online ? (queue.length ? "Syncing" : "Synced") : "Offline"}
          </span>
        </header>
        {notice}
        {message && <p className="error-text" role="alert">{message}</p>}
        <div aria-live="assertive">
          {alerts.map((m) => (
            <div className="red-banner" key={m.id}>
              <strong>New RED alert</strong>
              <span>{m.name}, {m.area}. {capital(m.signs)}, {m.reportedAt ? ago(m.reportedAt, now) : ""}</span>
              <a className="banner-button" href={`tel:${m.phone}`} onClick={() => onOpen(m)}>Call {m.name} now</a>
              <button className="banner-link" type="button" onClick={() => onOpen(m)}>See details</button>
            </div>
          ))}
        </div>
        <div className="filters" role="group" aria-label="Filter mothers by risk">
          {(["ALL", "RED", "AMBER", "GREEN"] as const).map((r) => (
            <button className={filter === r ? "filter active" : "filter"} type="button" key={r} aria-pressed={filter === r} onClick={() => setFilter(r)}>
              {r === "ALL" ? "All" : RISK_NAME[r]} {count(r)}
            </button>
          ))}
        </div>
        <div className="mother-list">
          {shown.map((m) => (
            <div className="mother-row" key={m.id}>
              <button className="row-open" type="button" onClick={() => onOpen(m)}>
                <strong>{m.name}</strong>
                <small>
                  {plural(m.months, "month")}, {m.area}. {capital(m.signs) || (m.unclear ? "Unclear message, call to check" : "No danger signs")}
                  {m.reportedAt ? `, ${ago(m.reportedAt, now)}` : ""}
                </small>
                {queue.some((a) => a.motherId === m.id && a.type !== "seen") && <small className="amber-text">Changes not synced yet</small>}
              </button>
              <span className={`risk-text ${m.risk.toLowerCase()}-text`}>{RISK_NAME[m.risk]}</span>
              <a className="phone-icon" href={`tel:${m.phone}`} aria-label={`Call ${m.name}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 3.2 5.5 4.1c-.8.3-1.3 1-1.2 1.9 1.1 7.1 6.6 12.6 13.7 13.7.8.1 1.6-.4 1.9-1.2l.9-2.7c.3-.8-.1-1.7-.9-2l-3-1.2c-.7-.3-1.5-.1-2 .5l-1 1c-2.2-1-3.9-2.7-4.9-4.9l1-1c.6-.6.8-1.4.5-2l-1.2-3c-.3-.8-1.2-1.2-2-.9Z" /></svg>
              </a>
            </div>
          ))}
          {!shown.length && <p className="empty">{data.syncedAt ? "No mothers in this list." : "Loading your mothers."}</p>}
        </div>
        <button className="offline-link" type="button" onClick={onSignOut}>Sign out</button>
      </section>
    </main>
  );
}

function Detail({ row, detail, waiting, online, notice, message, onBack, onAct, onTrip }: {
  row: WorklistRow; detail?: MotherDetail; waiting: ChpAction[]; online: boolean; notice: React.ReactNode; message: string;
  onBack: () => void; onAct: (type: ChpAction["type"], text?: string) => void; onTrip: () => void;
}) {
  const [note, setNote] = useState("");
  const visitWaiting = waiting.some((a) => a.type === "visited");
  return (
    <main className="phone-screen">
      <section className="app-card detail-card">
        <header className="detail-header">
          <button className="icon-button" type="button" aria-label="Back to your mothers" onClick={onBack}>←</button>
          <div>
            <h1>{row.name}</h1>
            <p>{plural(row.months, "month")}, {row.area}</p>
          </div>
          <span className={`risk-badge ${row.risk.toLowerCase()}-text`}>{RISK_NAME[row.risk]}</span>
        </header>
        {notice}
        {message && <p className="error-text" role="alert">{message}</p>}
        <a className="primary-button" href={`tel:${row.phone}`}>Call {row.name}</a>
        {detail?.trip ? (
          <button className="dark-button" type="button" onClick={onTrip}>See transport</button>
        ) : row.risk === "RED" && (
          <button className="dark-button" type="button" disabled={!online || waiting.some((a) => a.type === "transport")} onClick={() => onAct("transport")}>
            {online ? "Request transport" : "Transport needs a connection. Call instead"}
          </button>
        )}
        <form className="note-form" onSubmit={(e) => { e.preventDefault(); if (note.trim()) { onAct("note", note.trim()); setNote(""); } }}>
          <label className="field">Add a note
            <input className="note-input" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button className="dark-button" type="submit" disabled={!note.trim()}>Save note</button>
        </form>
        <button className="dark-button" type="button" disabled={visitWaiting} onClick={() => onAct("visited")}>
          {row.risk === "GREEN" ? "Mark visited" : "Mark visited and close case"}
        </button>
        {waiting.length > 0 && <p className="pending-copy" role="status">{plural(waiting.length, "change")} saved on this phone, not synced yet</p>}
        <h2>Next clinic visit</h2>
        <strong className="next-visit">{!detail ? (online ? "Loading" : "Not saved on this phone") : detail.nextVisitDate ? `${detail.nextVisitDate}, ${detail.facility}` : "No date set"}</strong>
        <h2>Timeline</h2>
        {detail ? (
          <div className="timeline">
            {detail.timeline.map((item, i) => (
              <div className={`timeline-item ${item.tone}-dot`} key={`${item.at}-${i}`}>
                <strong>{item.title}</strong>
                {item.text && <span>{item.text}</span>}
                <span>{time(item.at)}</span>
              </div>
            ))}
          </div>
        ) : <p className="empty">{online ? "Loading" : "The timeline was not saved on this phone before you went offline."}</p>}
      </section>
    </main>
  );
}

const TRIP_LABEL: Record<NonNullable<MotherDetail["trip"]>["status"], string> = {
  searching: "Finding a driver", accepted: "On the way", no_driver: "No driver", arrived: "Arrived", cancelled: "Cancelled",
};
function Trip({ name, trip, online, notice, onBack, onArrived }: {
  name: string; trip: NonNullable<MotherDetail["trip"]>; online: boolean; notice: React.ReactNode; onBack: () => void; onArrived: () => void;
}) {
  const steps: Array<{ tone: string; title: string; text: string }> = [
    { tone: "green", title: "Request sent to drivers", text: time(trip.requestedAt) },
  ];
  if (trip.noDriverAt) steps.push({ tone: "red", title: "No driver accepted", text: `${time(trip.noDriverAt)}. Arrange other transport now` });
  else if (trip.driver && trip.acceptedAt) steps.push({ tone: "green", title: "Driver accepted", text: `${trip.driver.name}, ${time(trip.acceptedAt)}` });
  else steps.push({ tone: "gray", title: "Waiting for a driver", text: "You will be alerted if nobody accepts" });
  if (trip.payment === "paid" && trip.paidAt) steps.push({ tone: "green", title: "Payment sent", text: `KSh ${trip.amount}, test payment, ${time(trip.paidAt)}` });
  if (trip.payment === "pending") steps.push({ tone: "gray", title: "Sending payment", text: `KSh ${trip.amount}, test payment` });
  if (trip.payment === "failed" && trip.paymentFailedAt) steps.push({ tone: "red", title: "Payment failed", text: `${time(trip.paymentFailedAt)}. Call the driver to check` });
  steps.push({ tone: "gray", title: "Arrived at facility", text: "Waiting for you to confirm" });
  return (
    <main className="phone-screen">
      <section className="app-card transport-card">
        <header className="transport-header">
          <button className="icon-button" type="button" aria-label={`Back to ${name}`} onClick={onBack}>←</button>
          <div>
            <h1>Transport for {name}</h1>
            <p>Requested {time(trip.requestedAt)}</p>
          </div>
          <span className={trip.status === "no_driver" ? "status-badge red-text" : "status-badge"}>{TRIP_LABEL[trip.status]}</span>
        </header>
        {notice}
        <div className="timeline transport-timeline" aria-live="polite">
          {steps.map((s) => (
            <div className={`timeline-item ${s.tone}-dot`} key={s.title}><strong>{s.title}</strong><span>{s.text}</span></div>
          ))}
        </div>
        {trip.driver && <a className="primary-button" href={`tel:${trip.driver.phone}`}>Call {trip.driver.name}</a>}
        <button className="dark-button" type="button" disabled={!online} onClick={onArrived}>Mark arrived and close case</button>
      </section>
    </main>
  );
}
