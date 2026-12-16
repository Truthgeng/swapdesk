import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));

const auth = await import("../src/lib/auth");
const { spamCheck, PER_DEVICE, PER_NETWORK } = await import("../src/lib/spam");
import type { Quote } from "../src/lib/types";

describe("PIN recovery code", () => {
  it("makes 12-character codes with no look-alike letters", () => {
    const code = auth.newRecoveryCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(auth.newRecoveryCode()).not.toBe(code);
  });

  it("keeps the PIN working and checks the code, forgiving case, spaces and O for 0", () => {
    const code = "7KD2-XP0M-9QWE";
    const stored = auth.withRecoveryCode(auth.hashPin("2468"), code);
    expect(auth.verifyPin("2468", stored)).toBe(true);
    expect(auth.hasRecoveryCode(stored)).toBe(true);
    expect(auth.verifyRecoveryCode(code, stored)).toBe(true);
    expect(auth.verifyRecoveryCode("7kd2 xpom 9qwe", stored)).toBe(true);
    expect(auth.verifyRecoveryCode("7KD2-XP0M-9QWF", stored)).toBe(false);
  });

  it("keeps the recovery code when the PIN changes", () => {
    const stored = auth.withRecoveryCode(auth.hashPin("1111"), "AAAA-BBBB-CCCC");
    const changed = auth.withNewPin(stored, "2222");
    expect(auth.verifyPin("2222", changed)).toBe(true);
    expect(auth.verifyPin("1111", changed)).toBe(false);
    expect(auth.verifyRecoveryCode("AAAA-BBBB-CCCC", changed)).toBe(true);
  });

  it("works for shops made before recovery codes", () => {
    const old = auth.hashPin("4321");
    expect(auth.verifyPin("4321", old)).toBe(true);
    expect(auth.hasRecoveryCode(old)).toBe(false);
    expect(auth.verifyRecoveryCode("AAAA-BBBB-CCCC", old)).toBe(false);
  });
});

const now = Date.UTC(2026, 11, 17, 12, 0, 0);
const quote = (minsAgo: number, d: string, n: string): Quote =>
  ({ createdAt: new Date(now - minsAgo * 60_000).toISOString(), snapshot: { from: { d, n } } }) as unknown as Quote;

describe("spam guard", () => {
  it("lets a normal customer through", () => {
    expect(spamCheck([quote(5, "a", "x"), quote(10, "a", "x")], { d: "a", n: "x" }, now)).toBeNull();
  });

  it("stops one device after its hourly limit and says when to try again", () => {
    const recent = Array.from({ length: PER_DEVICE }, (_, i) => quote(40 - i, "a", "x"));
    expect(spamCheck(recent, { d: "a", n: "x" }, now)).toMatch(/in 20 minutes/);
    expect(spamCheck(recent, { d: "b", n: "y" }, now)).toBeNull();
  });

  it("forgets quotes older than an hour", () => {
    const recent = Array.from({ length: PER_DEVICE }, () => quote(61, "a", "x"));
    expect(spamCheck(recent, { d: "a", n: "x" }, now)).toBeNull();
  });

  it("allows more per network, since many people share one IP on mobile data", () => {
    const shared = Array.from({ length: PER_DEVICE + 2 }, (_, i) => quote(i, `dev${i}`, "x"));
    expect(spamCheck(shared, { d: "new", n: "x" }, now)).toBeNull();
    const flood = Array.from({ length: PER_NETWORK }, (_, i) => quote(i, `dev${i}`, "x"));
    expect(spamCheck(flood, { d: "new", n: "x" }, now)).toMatch(/your network/);
  });
});
