import { after } from "next/server";
import { callbackKeyOk } from "../../../lib/config.ts";
import { perform } from "../../../lib/effects.ts";
import { fill, USSD } from "../../../lib/messages.ts";
import { act } from "../../../lib/service.ts";
import { handleUssd } from "../../../lib/ussd.ts";

/** Africa's Talking USSD callback. */
export async function POST(request: Request) {
  if (!callbackKeyOk(new URL(request.url).searchParams.get("key"))) return new Response("Forbidden", { status: 403 });
  let text: string;
  try {
    const form = await request.formData();
    const { result, effects } = await act((c) => handleUssd(c, {
      sessionId: String(form.get("sessionId") ?? ""), phoneNumber: String(form.get("phoneNumber") ?? ""), text: String(form.get("text") ?? ""),
    }));
    text = result;
    after(() => perform(effects)); // answer the phone first: USSD sessions time out quickly
  } catch (error) {
    console.error("USSD failed:", (error as Error).message);
    text = `END ${fill(USSD.error, "sw")}`;
  }
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
