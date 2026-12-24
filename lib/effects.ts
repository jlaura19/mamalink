/** Sends SMS and payments. Only sandbox addresses are used: this prototype cannot move real money. */
import { getDb } from "./db.ts";
import { act, paymentResult, type Effect } from "./service.ts";

const TIMEOUT = 10_000;
const env = (name: string) => process.env[name] ?? "";
export const smsIsLive = () => Boolean(env("AT_API_KEY"));
export const darajaIsLive = () => Boolean(env("DARAJA_CONSUMER_KEY") && env("DARAJA_SECURITY_CREDENTIAL") && env("APP_URL"));

async function sendSms(to: string, message: string): Promise<string> {
  if (!smsIsLive()) return "simulated";
  const form = new URLSearchParams({ username: "sandbox", to, message });
  if (env("AT_SENDER")) form.set("from", env("AT_SENDER"));
  const res = await fetch("https://api.sandbox.africastalking.com/version1/messaging", {
    method: "POST", headers: { apiKey: env("AT_API_KEY"), Accept: "application/json" }, body: form, signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) return `failed: HTTP ${res.status}`;
  const body = await res.json() as { SMSMessageData?: { Message?: string; Recipients?: Array<{ status: string; statusCode: number }> } };
  const first = body.SMSMessageData?.Recipients?.[0];
  return first && first.statusCode >= 100 && first.statusCode < 200 ? "sent" : `failed: ${first?.status ?? body.SMSMessageData?.Message ?? "no recipient"}`;
}

async function sendPayment(e: Extract<Effect, { type: "pay" }>): Promise<void> {
  if (!darajaIsLive()) {
    const ok = env("SIMULATE_PAYMENT") !== "fail";
    await perform((await act((c) => paymentResult(c, e.voucherId, ok, "simulated"))).effects);
    return;
  }
  const base = "https://sandbox.safaricom.co.ke";
  const basic = Buffer.from(`${env("DARAJA_CONSUMER_KEY")}:${env("DARAJA_CONSUMER_SECRET")}`).toString("base64");
  const login = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${basic}` }, signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!login.ok) throw new Error(`Daraja login HTTP ${login.status}`);
  const { access_token } = await login.json() as { access_token: string };
  const callback = `${env("APP_URL").replace(/\/$/, "")}/api/payments/${encodeURIComponent(env("CALLBACK_SECRET") || "local")}/${e.voucherId}`;
  const res = await fetch(`${base}/mpesa/b2c/v3/paymentrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT),
    body: JSON.stringify({
      OriginatorConversationID: e.voucherId, InitiatorName: env("DARAJA_INITIATOR") || "testapi",
      SecurityCredential: env("DARAJA_SECURITY_CREDENTIAL"), CommandID: "BusinessPayment", Amount: e.amount,
      PartyA: env("DARAJA_SHORTCODE") || "600000",
      PartyB: env("DARAJA_TEST_MSISDN") || "254708374149", // the sandbox only pays its own test number
      Remarks: "MamaLink trip", QueueTimeOutURL: `${callback}/timeout`, ResultURL: `${callback}/result`, Occassion: "Trip",
    }),
  });
  const body = await res.json().catch(() => ({})) as { ResponseCode?: string; errorMessage?: string };
  if (!res.ok || body.ResponseCode !== "0") throw new Error(body.errorMessage ?? `Daraja HTTP ${res.status}`);
  // Accepted for processing. The result arrives at the callback address.
}

export async function perform(effects: Effect[]): Promise<void> {
  await Promise.all(effects.map(async (e) => {
    if (e.type === "sms") {
      const status = await sendSms(e.to, e.text).catch((err: Error) => `failed: ${err.name}`);
      if (status.startsWith("failed")) console.error("SMS not sent:", status); // never log the number or text
      if (!e.messageId) return;
      await (await getDb()).tx(async (t) => {
        const m = await t.get("messages", e.messageId);
        if (m) t.set("messages", { ...m, deliveryStatus: status });
      });
    } else {
      await sendPayment(e).catch(async (err: Error) => {
        console.error("Payment request failed:", err.message);
        await perform((await act((c) => paymentResult(c, e.voucherId, false, err.message))).effects);
      });
    }
  }));
}
