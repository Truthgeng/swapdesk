import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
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

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(pin, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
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
