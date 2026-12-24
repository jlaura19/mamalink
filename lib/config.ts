import { timingSafeEqual } from "node:crypto";

const isProd = () => process.env.NODE_ENV === "production";

/** Signs sessions and protects phone numbers. Changing it makes stored phone numbers unreadable. */
export function appSecret(): string {
  const secret = process.env.APP_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (isProd()) throw new Error("APP_SECRET must be set to at least 32 characters");
  return "local-development-only-secret-not-for-hosting";
}

/** Providers do not sign their callbacks, so each callback URL carries a shared secret. */
export function callbackKeyOk(given: string | null | undefined): boolean {
  const expected = process.env.CALLBACK_SECRET;
  if (!expected) return !isProd();
  const a = Buffer.from(given ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const simulatorEnabled = () => !isProd() || process.env.ENABLE_SIMULATOR === "true";
export const usingFirestore = () =>
  Boolean(process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIRESTORE_EMULATOR_HOST);

const positive = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
/** Placeholder amount: the real value needs local validation. Never above the per-trip cap. */
export const voucherAmount = () => Math.min(positive(process.env.VOUCHER_KES, 500), 1000);
export const driverTimeoutMs = () => positive(process.env.DRIVER_TIMEOUT_MINUTES, 10) * 60_000;
export const ussdCode = () => process.env.USSD_CODE || "*384*0000#";

/** Replaceable in tests. */
export const clock = { now: () => Date.now() };
