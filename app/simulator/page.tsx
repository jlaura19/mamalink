"use client";

import { useCallback, useEffect, useState } from "react";

interface Info {
  people: Array<{ label: string; phone: string }>;
  messages: Array<{ id: string; direction: "in" | "out"; text: string; status: string; at: number; who: string; mine: boolean }>;
  code: string; sms: string; payments: string;
}
async function post<T>(body: object): Promise<T> {
  const res = await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json() as T & { message?: string };
  if (!res.ok) throw new Error(json.message ?? "The simulator did not answer");
  return json;
}

export default function Simulator() {
  const [info, setInfo] = useState<Info | null>(null);
  const [phone, setPhone] = useState("");
  const [session, setSession] = useState<{ id: string; answers: string[]; screen: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [sms, setSms] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (p: string) => {
    try {
      const next = await post<Info>({ op: "info", phone: p });
      setInfo(next);
      if (!p) setPhone(next.people[0].phone);
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => {
    const first = setTimeout(() => void refresh(phone), 0);
    const timer = setInterval(() => void refresh(phone), 4000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [phone, refresh]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await fn(); await refresh(phone); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const send = (id: string, answers: string[]) => run(async () => {
    const { screen } = await post<{ screen: string }>({ op: "ussd", phone, sessionId: id, text: answers.join("*") });
    setSession({ id, answers, screen });
    setAnswer("");
  });
  const live = session?.screen.startsWith("CON ");
  const time = (at: number) => new Date(at).toLocaleTimeString("en-KE", { timeZone: "Africa/Nairobi", hour: "2-digit", minute: "2-digit" });
  const mine = info?.messages.filter((m) => m.mine) ?? [];

  return (
    <main className="sim">
      <header>
        <h1>MamaLink phone simulator</h1>
        <p>Acts as any phone on the network. Open the <a href="/" target="_blank">CHP dashboard</a> beside it. SMS: {info?.sms ?? "loading"}. Payments: {info?.payments ?? "loading"}.</p>
        <label className="field">This phone belongs to
          <select value={phone} onChange={(e) => { setPhone(e.target.value); setSession(null); setReply(""); }}>
            {info?.people.map((p) => <option key={p.phone} value={p.phone}>{p.label}, {p.phone}</option>)}
          </select>
        </label>
        {error && <p className="error-text" role="alert">{error}</p>}
      </header>
      <div className="sim-grid">
        <section className="app-card">
          <h2>USSD</h2>
          <pre className="ussd-screen" aria-live="polite">{session ? session.screen.slice(4) : `Dial ${info?.code ?? ""} to start`}</pre>
          {live && session ? (
            <form className="sim-form" onSubmit={(e) => { e.preventDefault(); void send(session.id, [...session.answers, answer]); }}>
              <label className="field">Your answer<input value={answer} onChange={(e) => setAnswer(e.target.value)} autoComplete="off" autoFocus /></label>
              <button className="primary-button" disabled={busy}>Send</button>
              <button className="dark-button" type="button" onClick={() => setSession(null)}>Hang up</button>
            </form>
          ) : <button className="primary-button" type="button" disabled={busy || !phone} onClick={() => void send(crypto.randomUUID(), [])}>Dial {info?.code}</button>}
        </section>
        <section className="app-card">
          <h2>SMS on this phone</h2>
          <div className="sms-list">
            {reply && <p className="sms out">{reply}</p>}
            {mine.map((m) => <p className={`sms ${m.direction}`} key={m.id}>{m.text}<small>{time(m.at)}</small></p>)}
            {!mine.length && !reply && <p className="empty">No messages yet.</p>}
          </div>
          <form className="sim-form" onSubmit={(e) => {
            e.preventDefault();
            void run(async () => { setReply((await post<{ reply?: string }>({ op: "sms", phone, text: sms })).reply ?? ""); setSms(""); });
          }}>
            <label className="field">Text MamaLink<input value={sms} onChange={(e) => setSms(e.target.value)} placeholder="damu inatoka" autoComplete="off" /></label>
            <button className="primary-button" disabled={busy || !sms.trim()}>Send SMS</button>
          </form>
        </section>
        <section className="app-card">
          <h2>All messages on the network</h2>
          <div className="sms-list tall">
            {info?.messages.map((m) => (
              <p className={`sms ${m.direction}`} key={m.id}><small>{m.direction === "out" ? "To" : "From"} {m.who}, {time(m.at)}, {m.status}</small>{m.text}</p>
            ))}
          </div>
          <button className="dark-button" type="button" disabled={busy} onClick={() => {
            if (window.confirm("Erase everything and load the demo data again?")) void run(async () => { await post({ op: "reset" }); setSession(null); setReply(""); });
          }}>Reset demo data</button>
        </section>
      </div>
    </main>
  );
}
