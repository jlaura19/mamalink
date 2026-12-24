import { after } from "next/server";
import { currentChpId } from "../../../lib/auth.ts";
import { perform } from "../../../lib/effects.ts";
import { act, chpAction, type ChpAction } from "../../../lib/service.ts";

const TYPES = ["seen", "note", "visited", "transport", "arrived"];

export async function POST(request: Request) {
  const chpId = await currentChpId();
  if (!chpId) return Response.json({ message: "Sign in" }, { status: 401 });
  const a = await request.json().catch(() => null) as Partial<ChpAction> | null;
  if (!a || !TYPES.includes(a.type ?? "") || !/^[\w-]{8,64}$/.test(String(a.id)) || !/^[a-f0-9]{32}$/.test(String(a.motherId)) ||
    !Number.isFinite(a.at) || (a.text !== undefined && typeof a.text !== "string")) {
    return Response.json({ message: "That request is not valid" }, { status: 400 });
  }
  const { result, effects } = await act((c) => chpAction(c, chpId, a as ChpAction));
  after(() => perform(effects));
  return Response.json(result, { status: result.ok ? 200 : 409 });
}
