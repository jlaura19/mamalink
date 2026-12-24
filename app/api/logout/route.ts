import { logout } from "../../../lib/auth.ts";

export async function POST() {
  await logout();
  return Response.json({ ok: true });
}
