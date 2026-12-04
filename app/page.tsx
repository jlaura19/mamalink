"use client";

import { useState } from "react";

type Screen = "login" | "worklist" | "detail" | "transport" | "offline";
type Risk = "Red" | "Amber" | "Green";

const mothers: Array<{
  name: string;
  months: number;
  area: string;
  report: string;
  risk: Risk;
  pending?: boolean;
}> = [
  { name: "Halima", months: 5, area: "Area A", report: "Bleeding, 12 min ago", risk: "Red" },
  { name: "Grace", months: 7, area: "Area B", report: "Dizziness, 3 h ago", risk: "Amber" },
  { name: "Amina", months: 3, area: "Area A", report: "No reports", risk: "Green" },
];

function ArrowLeft({ onClick }: { onClick: () => void }) {
  return (
    <button className="icon-button back-button" type="button" aria-label="Go back" onClick={onClick}>
      <span aria-hidden="true">←</span>
    </button>
  );
}

function PhoneIcon() {
  return (
    <span className="phone-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M8.2 3.2 5.5 4.1c-.8.3-1.3 1-1.2 1.9 1.1 7.1 6.6 12.6 13.7 13.7.8.1 1.6-.4 1.9-1.2l.9-2.7c.3-.8-.1-1.7-.9-2l-3-1.2c-.7-.3-1.5-.1-2 .5l-1 1c-2.2-1-3.9-2.7-4.9-4.9l1-1c.6-.6.8-1.4.5-2l-1.2-3c-.3-.8-1.2-1.2-2-.9Z"/></svg>
    </span>
  );
}

export default function Page() {
  const [screen, setScreen] = useState<Screen>("login");
  const [filter, setFilter] = useState<"All" | Risk>("All");
  const [offline, setOffline] = useState(false);
  const [note, setNote] = useState("");
  const [pendingNote, setPendingNote] = useState(false);

  const visibleMothers = filter === "All"
    ? mothers
    : mothers.filter((mother) => mother.risk === filter);

  if (screen === "login") {
    return (
      <main className="phone-screen">
        <p className="screen-label">Sign in</p>
        <section className="app-card login-card">
          <div>
            <h1>MamaLink for CHPs</h1>
            <p className="subtitle">Sign in to see your mothers</p>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); setScreen("worklist"); }}>
            <label>
              <span className="sr-only">Phone number</span>
              <input aria-label="Phone number" placeholder="Phone number" />
            </label>
            <label>
              <span className="sr-only">PIN</span>
              <input aria-label="PIN" type="password" placeholder="PIN" />
            </label>
            <button className="primary-button" type="submit">Sign in</button>
          </form>
          <p className="sync-line">⌁ Online, last synced 2 min ago</p>
        </section>
      </main>
    );
  }

  if (screen === "detail") {
    return (
      <main className="phone-screen">
        <p className="screen-label">Mother Detail</p>
        <section className="app-card detail-card">
          <header className="detail-header">
            <ArrowLeft onClick={() => setScreen("worklist")} />
            <div>
              <h1>Halima</h1>
              <p>5 months, Area A</p>
            </div>
            <span className="risk-badge red">Red</span>
          </header>
          <h2>Timeline</h2>
          <div className="timeline">
            <div className="timeline-item red-dot">
              <strong>Reported bleeding by USSD</strong>
              <span>Today, 10:42</span>
            </div>
            <div className="timeline-item gray-dot">
              <strong>Alert sent to you</strong>
              <span>Today, 10:42</span>
            </div>
            <div className="timeline-item gray-dot">
              <strong>No danger signs reported</strong>
              <span>Yesterday</span>
            </div>
          </div>
          <p className="timeline-label">Next clinic visit</p>
          <strong className="next-visit">Dec 3, Kiambu health centre</strong>
          <input
            className="note-input"
            aria-label="Add a note"
            placeholder="Add a note"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setPendingNote(true);
            }}
          />
          <button className="primary-button" type="button" onClick={() => window.location.href = "tel:+"}>Call Halima</button>
          <button className="dark-button" type="button" onClick={() => setScreen("transport")}>Request transport</button>
          <button
            className="dark-button"
            type="button"
            onClick={() => setPendingNote(true)}
          >
            {pendingNote ? "Pending sync" : "Mark visited"}
          </button>
          {pendingNote && <p className="pending-copy">Saved locally · pending sync</p>}
        </section>
      </main>
    );
  }

  if (screen === "transport") {
    return (
      <main className="phone-screen">
        <p className="screen-label">Transport Status</p>
        <section className="app-card transport-card">
          <header className="transport-header">
            <ArrowLeft onClick={() => setScreen("detail")} />
            <div>
              <h1>Transport for Halima</h1>
              <p>Requested 10:44</p>
            </div>
            <span className="status-badge">In progress</span>
          </header>
          <div className="timeline transport-timeline">
            <div className="timeline-item green-dot">
              <strong>Request sent to drivers</strong>
              <span>10:44</span>
            </div>
            <div className="timeline-item green-dot">
              <strong>Driver accepted</strong>
              <span>Otieno, 07xx xxx xxx, 10:47</span>
            </div>
            <div className="timeline-item green-dot">
              <strong>Payment sent</strong>
              <span>Sandbox payment, 10:47</span>
            </div>
            <div className="timeline-item gray-dot">
              <strong>Arrived at facility</strong>
              <span>Waiting for you to confirm</span>
            </div>
          </div>
          <button className="primary-button" type="button" onClick={() => setScreen("worklist")}>Mark arrived</button>
          <button className="dark-button" type="button" onClick={() => window.location.href = "tel:+"}>Call driver</button>
          <p className="no-driver-note">No driver yet after 10 minutes? You get an alert to arrange transport yourself.</p>
        </section>
      </main>
    );
  }

  if (screen === "offline") {
    return (
      <main className="phone-screen">
        <p className="screen-label">Offline State</p>
        <section className="app-card offline-card">
          <header className="offline-header">
            <div>
              <h1>Your mothers</h1>
              <p>Mary W., Kiambu</p>
            </div>
            <span className="offline-badge">⌁ Offline</span>
          </header>
          <div className="offline-warning">
            <strong>You're offline</strong>
            <p>Your changes are saved on this phone and will sync when you reconnect. Last synced 1 h ago.</p>
          </div>
          <button className="mother-row" type="button" onClick={() => setScreen("detail")}>
            <span><strong>Halima</strong><small>Note added, not synced</small></span>
            <span className="row-status"><small>Pending</small><b className="risk-text red-text">Red</b></span>
          </button>
          <button className="mother-row" type="button" onClick={() => setScreen("detail")}>
            <span><strong>Grace</strong><small>Marked visited, not synced</small></span>
            <span className="row-status"><small>Pending</small><b className="risk-text amber-text">Amber</b></span>
          </button>
          <button className="mother-row" type="button" onClick={() => setScreen("detail")}>
            <span><strong>Amina</strong><small>3 months, Area A</small></span>
            <b className="risk-text green-text">Green</b>
          </button>
          <p className="offline-note">New alerts can't arrive while offline. The CHP also gets an SMS for every RED case.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="phone-screen">
      <p className="screen-label">Worklist (home)</p>
      <section className="app-card worklist-card">
        <header className="worklist-header">
          <div>
            <h1>Your mothers</h1>
            <p>Mary W., Kiambu</p>
          </div>
          <button className="sync-status" type="button" onClick={() => setOffline(!offline)}>
            <span className={offline ? "offline-dot" : "online-dot"} />
            {offline ? "Offline" : "Synced"}
          </button>
        </header>
        <button className="red-banner" type="button" onClick={() => setScreen("detail")}>
          <strong>New RED alert</strong>
          <span>Halima, Area A. Bleeding, 12 min ago</span>
          <span className="banner-button">Call Halima now</span>
        </button>
        <div className="filters" aria-label="Filter mothers by risk">
          {(["All", "Red", "Amber", "Green"] as const).map((option) => (
            <button
              className={filter === option ? "filter active" : "filter"}
              type="button"
              key={option}
              onClick={() => setFilter(option)}
            >
              {option === "All" ? "All 24" : `${option} ${option === "Red" ? "2" : option === "Amber" ? "5" : "17"}`}
            </button>
          ))}
        </div>
        <div className="mother-list">
          {visibleMothers.map((mother) => (
            <button className="mother-row" type="button" key={mother.name} onClick={() => setScreen("detail")}>
              <span>
                <strong>{mother.name}</strong>
                <small>{mother.months} months, {mother.area}. {mother.report}</small>
              </span>
              <span className={`risk-text ${mother.risk.toLowerCase()}-text`}>
                {mother.risk}
              </span>
              <PhoneIcon />
            </button>
          ))}
        </div>
        <button className="offline-link" type="button" onClick={() => setScreen("offline")}>
          Preview offline state
        </button>
      </section>
    </main>
  );
}
