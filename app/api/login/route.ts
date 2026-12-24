import { login } from "../../../lib/auth.ts";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { phone?: unknown; pin?: unknown };
  const chp = await login(body.phone, body.pin);
  if (chp === "locked") return Response.json({ message: "Too many tries. Wait 15 minutes and try again." }, { status: 429 });
  if (!chp) return Response.json({ message: "Phone number or PIN is not correct." }, { status: 401 });
  return Response.json({ id: chp.id, name: chp.name });
}
