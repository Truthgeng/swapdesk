import "server-only";
import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "sd_session";
const DAYS = 14;

function secret(): string {
  const s = process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (s) return s;
  if (process.env.NODE_ENV === "production" && process.env.SWAPDESK_DEMO !== "1") {
    throw new Error("Set SESSION_SECRET before running in production.");
  }
  return "swapdesk-local-dev-secret";
}

// The stored value holds the PIN hash and, after "~", the recovery code hash:
// "salt:hash~salt:hash". Both live in the pin_hash column, so no schema change is needed.
const SEP = "~";
const pinPart = (stored: string) => stored.split(SEP)[0] ?? "";
const recoveryPart = (stored: string) => stored.split(SEP)[1] ?? "";

function hashSecret(v: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(v, salt, 32).toString("hex")}`;
}

function checkSecret(v: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(v, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export const hashPin = (pin: string) => hashSecret(pin);
export const verifyPin = (pin: string, stored: string) => checkSecret(pin, pinPart(stored));

// A new PIN keeps the recovery code that is already saved.
export function withNewPin(stored: string, pin: string): string {
  const rec = recoveryPart(stored);
  return rec ? `${hashPin(pin)}${SEP}${rec}` : hashPin(pin);
}

// Recovery codes: 12 characters from a set with no look-alikes (no I, L, O, U),
// shown as XXXX-XXXX-XXXX. That is 60 bits, too many to guess.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function newRecoveryCode(): string {
  let c = "";
  for (let i = 0; i < 12; i++) c += ALPHABET[randomInt(ALPHABET.length)];
  return `${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`;
}

export function normaliseRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
}

export const hasRecoveryCode = (stored: string) => recoveryPart(stored).includes(":");

export function withRecoveryCode(stored: string, code: string): string {
  return `${pinPart(stored)}${SEP}${hashSecret(normaliseRecoveryCode(code))}`;
}

export function verifyRecoveryCode(code: string, stored: string): boolean {
  const c = normaliseRecoveryCode(code);
  return c.length === 12 && hasRecoveryCode(stored) && checkSecret(c, recoveryPart(stored));
}

const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export async function startSession(shopId: string) {
  const exp = Date.now() + DAYS * 86_400_000;
  const value = `${shopId}.${exp}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function sessionShopId(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [shopId, exp, mac] = raw.split(".");
  if (!shopId || !exp || !mac) return null;
  const expected = sign(`${shopId}.${exp}`);
  if (expected.length !== mac.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(mac))) return null;
  if (Number(exp) < Date.now()) return null;
  return shopId;
}

// A short-lived token that lets the browser that made a quote add photos to it.
export function photoToken(quoteId: string): string {
  return sign(`photos:${quoteId}`);
}
export function checkPhotoToken(quoteId: string, token: string): boolean {
  const expected = photoToken(quoteId);
  return expected.length === token.length && timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

// A short, one-way tag for a device or network, used to count quotes per sender
// without keeping the raw IP address.
export function senderTag(kind: "device" | "net", value: string): string {
  return sign(`${kind}:${value}`).slice(0, 16);
}
