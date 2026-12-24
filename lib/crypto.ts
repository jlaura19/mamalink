import {
  createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual,
} from "node:crypto";
import { appSecret } from "./config.ts";

const key = (purpose: string) => createHash("sha256").update(`${purpose}:${appSecret()}`).digest();
export const hmac = (purpose: string, value: string) =>
  createHmac("sha256", key(purpose)).update(value).digest("hex");

/** Returns +2547XXXXXXXX / +2541XXXXXXXX, or null when it is not a Kenyan mobile number. */
export function normalizePhone(input: unknown): string | null {
  const digits = String(input ?? "").replace(/\D/g, "");
  const match = /^(?:254|0)?([17]\d{8})$/.exec(digits);
  return match ? `+254${match[1]}` : null;
}
export const phoneId = (phone: string) => hmac("phone", phone).slice(0, 32);

export function encrypt(text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key("encrypt"), iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}
export function decrypt(value: string): string {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key("encrypt"), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}
export function pinMatches(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(pin, salt, 32), Buffer.from(hash, "hex"));
}

export const SESSION_HOURS = 12;
export function makeSession(chpId: string, now: number): string {
  const body = `${chpId}.${now + SESSION_HOURS * 3_600_000}`;
  return `${body}.${hmac("session", body)}`;
}
export function readSession(token: string | undefined, now: number): string | null {
  const [chpId, expires, signature] = (token ?? "").split(".");
  if (!chpId || !expires || !signature) return null;
  const a = Buffer.from(signature);
  const b = Buffer.from(hmac("session", `${chpId}.${expires}`));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return Number(expires) > now ? chpId : null;
}
