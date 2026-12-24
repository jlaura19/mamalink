import { clock } from "./config.ts";
import { normalizePhone, pinMatches } from "./crypto.ts";
import { getDb } from "./db.ts";
import type { Chp } from "./types.ts";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

export async function checkLogin(phoneInput: unknown, pin: unknown): Promise<Chp | "locked" | null> {
  const phone = normalizePhone(phoneInput);
  if (!phone || typeof pin !== "string" || !/^\d{4,8}$/.test(pin)) return null;
  return (await getDb()).tx(async (t) => {
    const chp = (await t.find("chps", "phone", phone))[0];
    if (!chp) return null;
    const now = clock.now();
    if (chp.lockedUntil && chp.lockedUntil > now) return "locked";
    if (pinMatches(pin, chp.pinHash)) {
      if (chp.failedLogins) t.set("chps", { ...chp, failedLogins: 0, lockedUntil: undefined });
      return chp;
    }
    const failedLogins = chp.failedLogins + 1;
    const lock = failedLogins >= MAX_FAILS;
    t.set("chps", { ...chp, failedLogins: lock ? 0 : failedLogins, lockedUntil: lock ? now + LOCK_MS : undefined });
    return lock ? "locked" : null;
  });
}
