import { after } from "next/server";
import { currentChpId } from "../../../lib/auth.ts";
import { perform } from "../../../lib/effects.ts";
import { act, worklist } from "../../../lib/service.ts";

export async function GET() {
  const chpId = await currentChpId();
  if (!chpId) return Response.json({ message: "Sign in" }, { status: 401 });
  const { result, effects } = await act(async (c) => {
    const chp = await c.t.get("chps", chpId);
    return chp ? { chp: { id: chp.id, name: chp.name }, mothers: await worklist(c, chp) } : null;
  });
  if (!result) return Response.json({ message: "Sign in" }, { status: 401 });
  after(() => perform(effects));
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
