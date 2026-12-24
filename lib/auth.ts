import { cookies } from "next/headers";
import { checkLogin } from "./auth-check.ts";
import { clock, simulatorEnabled } from "./config.ts";
import { makeSession, readSession, SESSION_HOURS } from "./crypto.ts";
import { ensureSeeded } from "./seed.ts";

const COOKIE = "mamalink_session";

export async function login(phone: unknown, pin: unknown) {
  if (simulatorEnabled()) await ensureSeeded();
  const chp = await checkLogin(phone, pin);
  if (chp && chp !== "locked") {
    (await cookies()).set(COOKIE, makeSession(chp.id, clock.now()), {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_HOURS * 3600,
    });
  }
  return chp;
}
export const logout = async () => { (await cookies()).delete(COOKIE); };
export async function currentChpId(): Promise<string | null> {
  return readSession((await cookies()).get(COOKIE)?.value, clock.now());
}
