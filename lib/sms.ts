import { randomUUID } from "node:crypto";
import { ussdCode } from "./config.ts";
import { hmac, normalizePhone, phoneId } from "./crypto.ts";
import { fill, SMS } from "./messages.ts";
import { acceptTrip, isActive, reportSymptoms, requestTransport, withdraw, type Ctx } from "./service.ts";
import { normalizeText, readSymptoms } from "./triage.ts";
import type { Lang } from "./types.ts";

export const RATE_LIMIT = 5; // replies per phone per minute

/** Returns what was done, for tests and the simulator. Replies go out through the context. */
export async function handleSms(c: Ctx, req: { id?: string; from: string; text: string }): Promise<string> {
  const phone = normalizePhone(req.from);
  if (!phone) return "bad_number";
  const clean = normalizeText(req.text);

  const messageId = req.id ? `in-${hmac("message", req.id).slice(0, 32)}` : `in-${randomUUID()}`;
  if (req.id && (await c.t.get("messages", messageId))) return "duplicate";
  const log = (role: "mother" | "driver") => c.t.set("messages", {
    id: messageId, direction: "in", role, text: req.text.slice(0, 480), phoneRef: phoneId(phone), deliveryStatus: "received", sentAt: c.now,
  });

  const accept = /^(?:ndio|ndiyo|yes) ?(\d{4})$/.exec(clean);
  const driver = (await c.t.find("drivers", "phone", phone))[0];
  const found = await c.t.get("mothers", phoneId(phone));
  if (driver && (accept || !isActive(found))) {
    log("driver");
    if (accept) return acceptTrip(c, driver, accept[1]);
    if (driver.verified) c.sms("driver", phone, fill(SMS.driverBadCode, "sw"));
    return "bad_code";
  }
  if (!isActive(found)) {
    // Not registered means no consent: keep nothing, and give no risk advice.
    c.effects.push({ type: "sms", messageId: "", to: phone, text: fill(SMS.invite, "sw", { code: ussdCode() }) });
    return "invited";
  }

  const mother = found;
  log("mother");
  const fresh = !mother.smsWindow || c.now - mother.smsWindow.start >= 60_000;
  mother.smsWindow = fresh ? { start: c.now, count: 1 } : { start: mother.smsWindow!.start, count: mother.smsWindow!.count + 1 };
  const limited = mother.smsWindow.count > RATE_LIMIT;
  c.t.set("mothers", mother);
  const reply = (pair: { sw: string; en: string }, lang: Lang = mother.language) => c.sms("mother", phone, fill(pair, lang));

  if (/^(acha|stop)$/.test(clean)) {
    const { language } = mother;
    await withdraw(c, mother);
    c.effects.push({ type: "sms", messageId: "", to: phone, text: fill(SMS.stopped, language, { code: ussdCode() }) });
    return "withdrawn";
  }

  const wantsTransport = /\b(usafiri|transport)\b/.test(clean);
  const read = readSymptoms(req.text);
  let outcome = "";
  if (!wantsTransport || read.signs.length) {
    const report = await reportSymptoms(c, mother, {
      id: messageId, channel: "sms", signs: read.signs, riskLevel: read.riskLevel, text: req.text,
    });
    outcome = report.riskLevel;
    // Past the limit the text is still triaged, and a worsening case still gets its answer.
    if (!limited || report.changed) reply(SMS[report.riskLevel.toLowerCase() as "red" | "amber" | "green" | "unclear"], read.lang);
  }
  if (wantsTransport) {
    outcome = await requestTransport(c, mother, mother.id);
    if (!limited || outcome === "created") {
      reply({ created: SMS.transportRequested, exists: SMS.transportExists, not_red: SMS.transportNotRed }[outcome as "created" | "exists" | "not_red"]);
    }
  }
  return outcome;
}
