import { describe, expect, it } from "vitest";
import { computeQuote, formatNaira, valueKey, type CustomerPhone, type SwapRules } from "../src/lib/quote";

const rules: SwapRules = {
  values: {
    [valueKey("iphone-11", 128)]: 250_000,
    [valueKey("galaxy-s22-ultra", 256)]: 380_000,
  },
  deductions: {
    battery_below_85: { kind: "amount", value: 15_000 },
    battery_below_80: { kind: "amount", value: 30_000 },
    biometric_broken: { kind: "percent", value: 25 },
    screen_scratches: { kind: "amount", value: 10_000 },
    screen_cracked: { kind: "percent", value: 30 },
    screen_replaced: { kind: "amount", value: 25_000 },
    back_cracked: { kind: "amount", value: 30_000 },
    no_box: { kind: "amount", value: 5_000 },
  },
  floorPercent: 30,
  roundTo: 5_000,
};

const clean: CustomerPhone = {
  modelId: "iphone-11",
  storageGb: 128,
  batteryHealth: 90,
  biometricWorks: true,
  screen: "perfect",
  body: "clean",
  accountRemoved: true,
  repaired: false,
  hasBox: true,
};

describe("computeQuote", () => {
  it("values a clean phone at the shop's clean price", () => {
    const q = computeQuote(600_000, clean, rules);
    expect(q.status).toBe("ok");
    if (q.status !== "ok") return;
    expect(q.tradeInValue).toBe(250_000);
    expect(q.topUp).toBe(350_000);
    expect(q.lines).toEqual([]);
  });

  it("uses only the lower battery tier, not both", () => {
    const q = computeQuote(600_000, { ...clean, batteryHealth: 79 }, rules);
    if (q.status !== "ok") throw new Error(q.status);
    expect(q.lines.map((l) => l.key)).toEqual(["battery_below_80"]);
    expect(q.tradeInValue).toBe(220_000);
  });

  it("applies 80 to 84% battery tier", () => {
    const q = computeQuote(600_000, { ...clean, batteryHealth: 84 }, rules);
    if (q.status !== "ok") throw new Error(q.status);
    expect(q.lines.map((l) => l.key)).toEqual(["battery_below_85"]);
  });

  it("adds amount and percent deductions, off the clean price", () => {
    const q = computeQuote(600_000, { ...clean, biometricWorks: false, screen: "scratches", hasBox: false }, rules);
    if (q.status !== "ok") throw new Error(q.status);
    // 25% of 250k = 62,500; + 10,000 + 5,000 = 77,500 off -> 172,500 -> rounded down to 170,000
    expect(q.lines.reduce((s, l) => s + l.amount, 0)).toBe(77_500);
    expect(q.tradeInValue).toBe(170_000);
    expect(q.topUp).toBe(430_000);
  });

  it("never goes below the floor", () => {
    const q = computeQuote(
      600_000,
      { ...clean, batteryHealth: 70, biometricWorks: false, screen: "cracked", body: "cracked_back", hasBox: false },
      rules,
    );
    if (q.status !== "ok") throw new Error(q.status);
    expect(q.tradeInValue).toBe(75_000); // 30% of 250k
    expect(q.lines.at(-1)?.key).toBe("floor");
  });

  it("blocks a phone still signed in to iCloud", () => {
    const q = computeQuote(600_000, { ...clean, accountRemoved: false }, rules);
    expect(q.status).toBe("blocked");
    if (q.status === "blocked") expect(q.reason).toMatch(/iCloud/);
  });

  it("says Google for an Android phone that is still signed in", () => {
    const q = computeQuote(600_000, { ...clean, modelId: "galaxy-s22-ultra", storageGb: 256, accountRemoved: false }, rules);
    if (q.status !== "blocked") throw new Error(q.status);
    expect(q.reason).toMatch(/Google/);
  });

  it("says when the shop doesn't buy a model or storage", () => {
    expect(computeQuote(600_000, { ...clean, storageGb: 64 }, rules).status).toBe("not_buying");
    expect(computeQuote(600_000, { ...clean, modelId: "nope" }, rules).status).toBe("not_buying");
  });

  it("returns a negative top-up when the shop owes the customer", () => {
    const q = computeQuote(200_000, clean, rules);
    if (q.status !== "ok") throw new Error(q.status);
    expect(q.topUp).toBe(-50_000);
  });

  it("notes unknown battery health instead of guessing", () => {
    const q = computeQuote(600_000, { ...clean, batteryHealth: null }, rules);
    if (q.status !== "ok") throw new Error(q.status);
    expect(q.lines).toEqual([]);
    expect(q.notes[0]).toMatch(/checked at the shop/);
  });
});

describe("formatNaira", () => {
  it("formats with the naira sign and commas", () => {
    expect(formatNaira(1_250_000)).toBe("₦1,250,000");
  });
});
