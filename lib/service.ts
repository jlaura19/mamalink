import { randomInt, randomUUID } from "node:crypto";
import { areaById } from "./areas.ts";
import { clock, driverTimeoutMs, voucherAmount } from "./config.ts";
import { decrypt, encrypt, phoneId } from "./crypto.ts";
import { getDb, type Tx } from "./db.ts";
import { fill, SIGN_LABEL, SMS } from "./messages.ts";
import { assess, RISK_ORDER } from "./triage.ts";
import type {
  Alert, Chp, Driver, Lang, Message, Mother, ReportLevel, Sign, SymptomReport, Voucher,
} from "./types.ts";

/** Work done only after the data is safely stored, so a retry can never send or pay twice. */
export type Effect =
  | { type: "sms"; messageId: string; to: string; text: string }
  | { type: "pay"; voucherId: string; amount: number; mpesaNumber: string };

export class Ctx {
  effects: Effect[] = [];
  now = clock.now();
  t: Tx;
  constructor(t: Tx) { this.t = t; }

  sms(role: Message["role"], phone: string, text: string) {
    const id = randomUUID();
    this.t.set("messages", {
      id, direction: "out", role, text, phoneRef: phoneId(phone), deliveryStatus: "queued", sentAt: this.now,
    });
    this.effects.push({ type: "sms", messageId: id, to: phone, text });
  }
  audit(actorId: string, action: string, subjectId: string, metadata: Record<string, unknown> = {}, id: string = randomUUID()) {
    this.t.set("auditLog", { id, actorId, action, subjectId, metadata, createdAt: this.now });
  }
}

export async function act<T>(fn: (c: Ctx) => Promise<T>): Promise<{ result: T; effects: Effect[] }> {
  return (await getDb()).tx(async (t) => {
    const c = new Ctx(t); // rebuilt on every transaction attempt
    const result = await fn(c);
    return { result, effects: c.effects };
  });
}

export const isActive = (m: Mother | undefined): m is Mother => Boolean(m && !m.consentWithdrawnAt);
const contact = async (c: Ctx, m: { chpId: string }) => {
  const chp = await c.t.get("chps", m.chpId);
  return { chp: chp?.name ?? "MamaLink", phone: chp?.phone ?? "999" };
};
const signList = (signs: Sign[], lang: Lang) => signs.map((s) => SIGN_LABEL[s][lang]).join(", ");

export async function registerMother(c: Ctx, input: {
  phone: string; firstName: string; months: number; areaId: string; language: Lang; sessionId: string;
}): Promise<Mother> {
  const id = phoneId(input.phone);
  const existing = await c.t.get("mothers", id);
  if (isActive(existing)) return existing;
  const area = areaById(input.areaId);
  const chp = await c.t.get("chps", area.chpId);
  const estimatedDueDate = c.now + Math.max(0, 9 - input.months) * 30.4 * 86_400_000;
  const pregnancyId = randomUUID();
  const mother: Mother = {
    id, firstName: input.firstName, encryptedPhone: encrypt(input.phone), language: input.language,
    consentGivenAt: c.now, areaId: area.id, facilityId: area.facilityId, chpId: area.chpId,
    pregnancyId, estimatedDueDate, registeredInSession: input.sessionId,
  };
  c.t.set("mothers", mother);
  c.t.set("pregnancies", {
    id: pregnancyId, motherId: id, months: input.months, estimatedDueDate, status: "active", createdAt: c.now,
  });
  c.audit(id, "registered", id, { consent: true });
  c.sms("mother", input.phone, fill(SMS.registered, input.language, {
    name: input.firstName, facility: area.facility, chp: chp?.name ?? area.chpName,
  }));
  return mother;
}

export async function reportSymptoms(c: Ctx, mother: Mother, input: {
  id: string; channel: "ussd" | "sms"; signs: Sign[]; riskLevel?: ReportLevel; text?: string;
}): Promise<{ riskLevel: ReportLevel; changed: boolean }> {
  const seen = await c.t.get("symptomReports", input.id);
  if (seen) return { riskLevel: seen.riskLevel, changed: false };

  const rule = input.riskLevel === "UNCLEAR"
    ? { riskLevel: "UNCLEAR" as const, ruleTriggered: "UNCLEAR:no-match" }
    : assess(input.signs);
  const report: SymptomReport = {
    id: input.id, motherId: mother.id, pregnancyId: mother.pregnancyId, channel: input.channel,
    signs: input.signs, ...rule, reportedAt: c.now, text: input.text?.slice(0, 480),
  };
  const { riskLevel } = rule;
  let changed = false;
  if (riskLevel === "RED" || riskLevel === "AMBER") {
    const open = mother.openAlertId ? await c.t.get("alerts", mother.openAlertId) : undefined;
    const chp = await c.t.get("chps", mother.chpId);
    const newSigns = input.signs.filter((s) => !open?.signs.includes(s));
    const higher = !open || RISK_ORDER[riskLevel] > RISK_ORDER[open.riskLevel];
    changed = higher || newSigns.length > 0;
    const alert: Alert = open
      ? {
        ...open, riskLevel: higher ? riskLevel : open.riskLevel, signs: [...open.signs, ...newSigns],
        lastReportAt: c.now, lastReportId: report.id, seenAt: changed ? undefined : open.seenAt,
      }
      : {
        id: randomUUID(), motherId: mother.id, chpId: mother.chpId, openFor: mother.chpId,
        motherSnapshot: { firstName: mother.firstName, areaId: mother.areaId }, riskLevel, signs: input.signs,
        status: "open", createdAt: c.now, lastReportAt: c.now, lastReportId: report.id,
      };
    c.t.set("alerts", alert);
    mother.openAlertId = alert.id;
    if (higher) c.audit("system", "risk_changed", mother.id, { from: open?.riskLevel ?? "GREEN", to: riskLevel, alertId: alert.id });
    if (changed && alert.riskLevel === "RED" && chp) {
      c.sms("chp", chp.phone, fill(SMS.chpRed, "en", {
        name: mother.firstName, area: areaById(mother.areaId).name, signs: signList(alert.signs, "en"),
      }));
    }
  }
  mother.lastReport = { at: c.now, riskLevel, signs: input.signs };
  c.t.set("mothers", mother);
  c.t.set("symptomReports", report);
  c.audit(mother.id, "symptom_reported", mother.id, { reportId: report.id, riskLevel, channel: input.channel });
  return { riskLevel, changed };
}

async function announceNoDriver(c: Ctx, voucher: Voucher) {
  voucher.status = "no_driver";
  voucher.noDriverAt = c.now;
  c.t.set("vouchers", voucher);
  c.audit("system", "voucher_no_driver", voucher.id);
  const mother = await c.t.get("mothers", voucher.motherId);
  const who = await contact(c, voucher);
  if (isActive(mother)) {
    c.sms("chp", who.phone, fill(SMS.chpNoDriver, "en", { name: mother.firstName, area: areaById(voucher.areaId).name }));
    c.sms("mother", decrypt(mother.encryptedPhone), fill(SMS.noDriver, mother.language, who));
  }
}

export async function requestTransport(c: Ctx, mother: Mother, requestedBy: string): Promise<"created" | "exists" | "not_red"> {
  const alert = mother.openAlertId ? await c.t.get("alerts", mother.openAlertId) : undefined;
  if (!alert || alert.riskLevel !== "RED") return "not_red";
  if (alert.voucherId) return "exists"; // one voucher per RED case

  const drivers = (await c.t.find("drivers", "areaId", mother.areaId)).filter((d) => d.verified);
  const used = new Set((await c.t.find("vouchers", "status", "searching")).map((v) => v.code));
  let code = "";
  do code = String(randomInt(1000, 10000)); while (used.has(code));
  const voucher: Voucher = {
    id: randomUUID(), reportId: alert.lastReportId, alertId: alert.id, motherId: mother.id, chpId: mother.chpId,
    areaId: mother.areaId, code, amount: voucherAmount(), requestedBy, status: "searching", payment: "none",
    requestedAt: c.now, expiresAt: c.now + driverTimeoutMs(),
  };
  c.t.set("alerts", { ...alert, voucherId: voucher.id });
  c.t.set("vouchers", voucher);
  c.audit(requestedBy, "voucher_requested", voucher.id, { alertId: alert.id, amount: voucher.amount });
  if (!drivers.length) await announceNoDriver(c, voucher);
  for (const d of drivers) {
    c.sms("driver", d.phone, fill(SMS.driverOffer, "sw", {
      area: areaById(voucher.areaId).name, code, amount: voucher.amount,
    }));
  }
  return "created";
}

/** First valid reply wins. The transaction stops two drivers from taking the same trip. */
export async function acceptTrip(c: Ctx, driver: Driver, code: string): Promise<"accepted" | "taken" | "bad_code" | "ignored"> {
  if (!driver.verified) return "ignored";
  const matches = (await c.t.find("vouchers", "code", code))
    .filter((v) => v.areaId === driver.areaId).sort((a, b) => b.requestedAt - a.requestedAt);
  const voucher = matches[0];
  if (!voucher) {
    c.sms("driver", driver.phone, fill(SMS.driverBadCode, "sw"));
    return "bad_code";
  }
  if (voucher.driverId === driver.id) return "accepted"; // repeated reply
  if (voucher.status !== "searching" || voucher.expiresAt <= c.now) {
    c.sms("driver", driver.phone, fill(SMS.driverTaken, "sw"));
    return "taken";
  }
  const who = await contact(c, voucher);
  const mother = await c.t.get("mothers", voucher.motherId);
  Object.assign(voucher, { status: "accepted", driverId: driver.id, acceptedAt: c.now, payment: "pending" });
  c.t.set("vouchers", voucher);
  c.audit(driver.id, "voucher_accepted", voucher.id);
  const area = areaById(voucher.areaId);
  c.sms("driver", driver.phone, fill(SMS.driverAccepted, "sw", { area: area.name, facility: area.facility, ...who }));
  if (isActive(mother)) {
    c.sms("mother", decrypt(mother.encryptedPhone), fill(SMS.driverFound, mother.language, { driver: driver.name, phone: driver.phone }));
  }
  c.effects.push({ type: "pay", voucherId: voucher.id, amount: voucher.amount, mpesaNumber: driver.mpesaNumber });
  return "accepted";
}

/** A late success may correct an earlier failure; a paid voucher never goes back. */
export async function paymentResult(c: Ctx, voucherId: string, ok: boolean, ref: string) {
  const voucher = await c.t.get("vouchers", voucherId);
  if (!voucher || voucher.payment === "none" || voucher.payment === "paid") return;
  if (!ok && voucher.payment === "failed") return;
  const mother = ok ? undefined : await c.t.get("mothers", voucher.motherId);
  const who = await contact(c, voucher);
  voucher.payment = ok ? "paid" : "failed";
  voucher.paymentRef = ref.slice(0, 200);
  if (ok) voucher.paidAt = c.now; else voucher.paymentFailedAt = c.now;
  c.t.set("vouchers", voucher);
  c.audit("payments", ok ? "voucher_paid" : "voucher_payment_failed", voucher.id, { ref: voucher.paymentRef });
  if (!ok && voucher.status === "accepted" && isActive(mother)) {
    c.sms("chp", who.phone, fill(SMS.chpPaymentFailed, "en", { name: mother.firstName }));
    c.sms("mother", decrypt(mother.encryptedPhone), fill(SMS.paymentFailedMother, mother.language, who));
  }
}

export async function expireVouchers(c: Ctx): Promise<number> {
  const late = (await c.t.find("vouchers", "status", "searching")).filter((v) => v.expiresAt <= c.now);
  for (const v of late) await announceNoDriver(c, v);
  return late.length;
}

function closeAlert(c: Ctx, alert: Alert, mother: Mother, reason: string, actor: string) {
  c.t.set("alerts", { ...alert, status: "closed", openFor: undefined, closedAt: c.now, closeReason: reason });
  mother.openAlertId = undefined;
  c.audit(actor, "case_closed", alert.id, { reason });
}

/** Withdrawal erases the name and phone number and closes the case. */
export async function withdraw(c: Ctx, mother: Mother) {
  const alert = mother.openAlertId ? await c.t.get("alerts", mother.openAlertId) : undefined;
  const voucher = alert?.voucherId ? await c.t.get("vouchers", alert.voucherId) : undefined;
  const pregnancy = await c.t.get("pregnancies", mother.pregnancyId);
  const alerts = await c.t.find("alerts", "motherId", mother.id);
  if (voucher?.status === "searching") c.t.set("vouchers", { ...voucher, status: "cancelled" });
  if (pregnancy) c.t.set("pregnancies", { ...pregnancy, status: "withdrawn" });
  for (const a of alerts) c.t.set("alerts", { ...a, motherSnapshot: { ...a.motherSnapshot, firstName: "" } });
  if (alert) {
    closeAlert(c, { ...alert, motherSnapshot: { ...alert.motherSnapshot, firstName: "" } }, mother, "consent_withdrawn", mother.id);
  }
  c.t.set("mothers", { ...mother, firstName: "", encryptedPhone: "", consentWithdrawnAt: c.now });
  c.audit(mother.id, "consent_withdrawn", mother.id);
}

export interface ChpAction {
  id: string; motherId: string; type: "seen" | "note" | "visited" | "transport" | "arrived"; text?: string; at: number;
}
/** Safe to repeat: the phone resends queued actions after being offline. */
export async function chpAction(c: Ctx, chpId: string, a: ChpAction): Promise<{ ok: boolean; message?: string }> {
  const auditId = `chp-${chpId}-${a.id}`;
  if (await c.t.get("auditLog", auditId)) return { ok: true };
  const mother = await c.t.get("mothers", a.motherId);
  if (!isActive(mother) || mother.chpId !== chpId) return { ok: false, message: "Mother not found" };
  const alert = mother.openAlertId ? await c.t.get("alerts", mother.openAlertId) : undefined;
  const voucher = alert?.voucherId ? await c.t.get("vouchers", alert.voucherId) : undefined;
  const at = Math.min(a.at, c.now);
  // An action done offline must not hide a report that came in after it.
  const upToDate = alert && alert.lastReportAt <= at;

  if (a.type === "seen") {
    if (!alert || !upToDate || alert.seenAt) return { ok: true };
    c.t.set("alerts", { ...alert, seenAt: at });
  } else if (a.type === "note" || a.type === "visited") {
    const text = (a.text ?? "").trim().slice(0, 500);
    if (a.type === "note" && !text) return { ok: false, message: "The note is empty" };
    c.t.set("notes", { id: auditId, motherId: mother.id, chpId, kind: a.type, text, createdAt: at, syncedAt: c.now });
    const tripOpen = voucher && (voucher.status === "searching" || voucher.status === "accepted");
    if (a.type === "visited" && upToDate && !tripOpen) {
      closeAlert(c, alert, mother, "visited", chpId);
      c.t.set("mothers", mother);
    }
  } else if (a.type === "transport") {
    const result = await requestTransport(c, mother, chpId);
    if (result === "not_red") return { ok: false, message: "Transport is for RED cases only" };
  } else {
    if (!alert || !voucher) return { ok: false, message: "There is no open trip" };
    c.t.set("vouchers", { ...voucher, status: "arrived", arrivedAt: c.now });
    closeAlert(c, alert, mother, "arrived", chpId);
    c.t.set("mothers", mother);
  }
  c.audit(chpId, `chp_${a.type}`, mother.id, { at }, auditId);
  return { ok: true };
}

const monthsPregnant = (m: Mother, now: number) =>
  Math.min(9, Math.max(1, 9 - Math.floor((m.estimatedDueDate - now + 3_600_000) / (30.4 * 86_400_000))));

export interface WorklistRow {
  id: string; name: string; months: number; area: string; phone: string; risk: "RED" | "AMBER" | "GREEN";
  signs: string; reportedAt?: number; isNew: boolean; unclear: boolean;
}
const toRow = (m: Mother, alert: Alert | undefined, now: number): WorklistRow => ({
  id: m.id, name: m.firstName, months: monthsPregnant(m, now), area: areaById(m.areaId).name,
  phone: decrypt(m.encryptedPhone), risk: alert?.riskLevel ?? "GREEN",
  signs: alert ? signList(alert.signs, "en") : "", reportedAt: alert?.lastReportAt ?? m.lastReport?.at,
  isNew: Boolean(alert && !alert.seenAt), unclear: m.lastReport?.riskLevel === "UNCLEAR",
});

export async function worklist(c: Ctx, chp: Chp): Promise<WorklistRow[]> {
  await expireVouchers(c);
  const alerts = new Map((await c.t.find("alerts", "openFor", chp.id)).map((a) => [a.id, a]));
  return (await c.t.find("mothers", "chpId", chp.id)).filter(isActive)
    .map((m) => toRow(m, m.openAlertId ? alerts.get(m.openAlertId) : undefined, c.now))
    .sort((a, b) => RISK_ORDER[b.risk] - RISK_ORDER[a.risk] || Number(b.unclear) - Number(a.unclear) ||
      (b.reportedAt ?? 0) - (a.reportedAt ?? 0));
}

export interface TimelineItem { at: number; title: string; tone: "red" | "amber" | "green" | "gray"; text?: string }
export interface MotherDetail extends WorklistRow {
  facility: string; nextVisitDate?: string; timeline: TimelineItem[];
  trip?: {
    status: Voucher["status"]; payment: Voucher["payment"]; requestedAt: number; acceptedAt?: number; paidAt?: number;
    paymentFailedAt?: number; noDriverAt?: number; amount: number; driver?: { name: string; phone: string };
  };
}
export async function motherDetail(c: Ctx, chpId: string, motherId: string): Promise<MotherDetail | null> {
  const m = await c.t.get("mothers", motherId);
  if (!isActive(m) || m.chpId !== chpId) return null;
  const alert = m.openAlertId ? await c.t.get("alerts", m.openAlertId) : undefined;
  const voucher = alert?.voucherId ? await c.t.get("vouchers", alert.voucherId) : undefined;
  const driver = voucher?.driverId ? await c.t.get("drivers", voucher.driverId) : undefined;
  const timeline: TimelineItem[] = [{ at: m.consentGivenAt, title: "Registered and gave consent", tone: "gray" }];
  for (const r of await c.t.find("symptomReports", "motherId", m.id)) {
    if (r.reportedAt < m.consentGivenAt) continue; // reports from before a withdrawal stay hidden
    const via = r.channel === "ussd" ? "USSD" : "SMS";
    timeline.push({
      at: r.reportedAt, text: r.text ? `"${r.text}"` : undefined,
      tone: r.riskLevel === "UNCLEAR" ? "gray" : (r.riskLevel.toLowerCase() as "red" | "amber" | "green"),
      title: r.riskLevel === "UNCLEAR" ? "Message not understood. Call to check"
        : r.signs.length ? `Reported ${signList(r.signs, "en")} by ${via}` : `No danger signs reported by ${via}`,
    });
  }
  for (const n of await c.t.find("notes", "motherId", m.id)) {
    if (n.createdAt < m.consentGivenAt) continue;
    timeline.push({ at: n.createdAt, title: n.kind === "visited" ? "Visited" : "Note", tone: "gray", text: n.text || undefined });
  }
  timeline.sort((a, b) => b.at - a.at);
  return {
    ...toRow(m, alert, c.now), facility: areaById(m.areaId).facility, nextVisitDate: m.nextVisitDate, timeline,
    trip: voucher && {
      status: voucher.status, payment: voucher.payment, requestedAt: voucher.requestedAt, acceptedAt: voucher.acceptedAt,
      paidAt: voucher.paidAt, paymentFailedAt: voucher.paymentFailedAt, noDriverAt: voucher.noDriverAt, amount: voucher.amount,
      driver: driver && { name: driver.name, phone: driver.phone },
    },
  };
}
