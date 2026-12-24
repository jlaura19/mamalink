import { callbackKeyOk } from "../../../lib/config.ts";
import { perform } from "../../../lib/effects.ts";
import { act, expireVouchers } from "../../../lib/service.ts";

/** Finds trips no driver accepted in time. Call every minute; an open dashboard also triggers this check. */
export async function GET(request: Request) {
  if (!callbackKeyOk(new URL(request.url).searchParams.get("key"))) return new Response("Forbidden", { status: 403 });
  const { result, effects } = await act(expireVouchers);
  await perform(effects);
  return Response.json({ expired: result });
}
