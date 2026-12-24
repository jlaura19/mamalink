import { after } from "next/server";
import { callbackKeyOk } from "../../../../../../lib/config.ts";
import { perform } from "../../../../../../lib/effects.ts";
import { act, paymentResult } from "../../../../../../lib/service.ts";

/** Daraja B2C result and queue-timeout callbacks. */
export async function POST(request: Request, { params }: { params: Promise<{ key: string; voucherId: string; kind: string }> }) {
  const { key, voucherId, kind } = await params;
  if (!callbackKeyOk(decodeURIComponent(key))) return new Response("Forbidden", { status: 403 });
  const body = await request.json().catch(() => ({})) as { Result?: { ResultCode?: number | string; ResultDesc?: string; TransactionID?: string } };
  const ok = kind === "result" && String(body.Result?.ResultCode) === "0";
  const ref = ok ? body.Result?.TransactionID ?? "" : body.Result?.ResultDesc ?? kind;
  const { effects } = await act((c) => paymentResult(c, voucherId, ok, String(ref)));
  after(() => perform(effects));
  return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
