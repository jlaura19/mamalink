import { currentChpId } from "../../../../lib/auth.ts";
import { act, motherDetail } from "../../../../lib/service.ts";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const chpId = await currentChpId();
  if (!chpId) return Response.json({ message: "Sign in" }, { status: 401 });
  const { id } = await params;
  const { result } = await act((c) => motherDetail(c, chpId, id));
  if (!result) return Response.json({ message: "Mother not found" }, { status: 404 });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
