import { after } from "next/server";
import { callbackKeyOk } from "../../../lib/config.ts";
import { perform } from "../../../lib/effects.ts";
import { act } from "../../../lib/service.ts";
import { handleSms } from "../../../lib/sms.ts";

/** Africa's Talking incoming-message callback. */
export async function POST(request: Request) {
  if (!callbackKeyOk(new URL(request.url).searchParams.get("key"))) return new Response("Forbidden", { status: 403 });
  const form = await request.formData();
  const { effects } = await act((c) => handleSms(c, {
    id: form.get("id") ? String(form.get("id")) : undefined, from: String(form.get("from") ?? ""), text: String(form.get("text") ?? ""),
  }));
  after(() => perform(effects));
  return new Response("OK");
}
