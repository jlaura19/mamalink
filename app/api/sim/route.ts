import { callbackKeyOk, simulatorEnabled, usingFirestore, ussdCode } from "../../../lib/config.ts";
import { getDb } from "../../../lib/db.ts";
import { darajaIsLive, perform, smsIsLive } from "../../../lib/effects.ts";
import { DEMO, ensureSeeded, seedDemo } from "../../../lib/seed.ts";
import { act } from "../../../lib/service.ts";
import { handleSms } from "../../../lib/sms.ts";
import { handleUssd } from "../../../lib/ussd.ts";
import { normalizePhone, phoneId } from "../../../lib/crypto.ts";

/** Stands in for a phone and the mobile network. It runs the same code as the real callbacks. */
export async function POST(request: Request) {
  if (!simulatorEnabled()) return Response.json({ message: "The simulator is off" }, { status: 404 });
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const text = String(body.text ?? "").slice(0, 1000);
  await ensureSeeded();

  if (body.op === "ussd") {
    const { result, effects } = await act((c) => handleUssd(c, { sessionId: String(body.sessionId), phoneNumber: String(body.phone), text }));
    await perform(effects);
    return Response.json({ screen: result });
  }
  if (body.op === "sms") {
    const { result, effects } = await act((c) => handleSms(c, { from: String(body.phone), text }));
    await perform(effects);
    // Unregistered numbers are not stored, so their reply is returned here instead.
    const direct = effects.find((e) => e.type === "sms" && !e.messageId);
    return Response.json({ result, reply: direct?.type === "sms" ? direct.text : undefined });
  }
  if (body.op === "reset") {
    if (usingFirestore() && !(process.env.CALLBACK_SECRET && callbackKeyOk(String(body.key)))) {
      return Response.json({ message: "Reset needs the callback secret when hosted" }, { status: 403 });
    }
    await (await getDb()).clear();
    await seedDemo();
    return Response.json({ ok: true });
  }
  const people = [
    { label: "New mother (not registered)", phone: DEMO.newMother },
    ...DEMO.mothers.map((m) => ({ label: `${m.firstName}, mother`, phone: m.phone })),
    ...DEMO.drivers.map((d) => ({ label: `${d.name}, driver${d.verified ? "" : " (not verified)"}`, phone: d.phone })),
    ...DEMO.chps.map((c) => ({ label: `${c.name}, CHP`, phone: c.phone })),
  ];
  const names = new Map(people.map((p) => [phoneId(p.phone), p.label]));
  const own = normalizePhone(body.phone);
  const messages = (await (await getDb()).recent("messages", "sentAt", 60)).map((m) => ({
    id: m.id, direction: m.direction, text: m.text, status: m.deliveryStatus, at: m.sentAt,
    who: names.get(m.phoneRef) ?? m.role, mine: own ? m.phoneRef === phoneId(own) : false,
  }));
  return Response.json({ people, messages, code: ussdCode(), sms: smsIsLive() ? "sandbox" : "simulated", payments: darajaIsLive() ? "sandbox" : "simulated" });
}
