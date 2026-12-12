import { describe, expect, it } from "vitest";
import { computeCashOffer, valueKey, type CustomerPhone, type SwapRules } from "../src/lib/quote";
import { checkDeviceId, luhnOk } from "../src/lib/imei";
import { dict, parseLang } from "../src/lib/i18n";
import { getPhone } from "../src/lib/phones";

const rules: SwapRules = {
  values: { [valueKey("iphone-11", 128)]: 250_000 },
  deductions: { no_box: { kind: "amount", value: 5_000 } },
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

describe("computeCashOffer", () => {
  it("pays 90% of the swap value by default, rounded down", () => {
    const q = computeCashOffer(clean, rules);
    if (q.status !== "ok") throw new Error(q.status);
    // 90% of 250k = 225,000
    expect(q.tradeInValue).toBe(225_000);
    expect(q.newPrice).toBe(0);
    expect(q.lines.at(-1)?.key).toBe("cash");
  });

  it("uses the shop's own percent", () => {
    const q = computeCashOffer({ ...clean, hasBox: false }, { ...rules, cashPercent: 80 });
    if (q.status !== "ok") throw new Error(q.status);
    // 245k swap value x 80% = 196,000 -> 195,000
    expect(q.tradeInValue).toBe(195_000);
  });

  it("refuses when the shop turned cash offers off", () => {
    expect(computeCashOffer(clean, { ...rules, buysForCash: false }).status).toBe("not_buying");
  });
});

describe("checkDeviceId", () => {
  const phone = getPhone("iphone-11");
  it("accepts a valid IMEI with spaces", () => {
    expect(luhnOk("490154203237518")).toBe(true);
    expect(checkDeviceId("49015420 3237518", phone)).toEqual({ ok: true, value: "490154203237518" });
  });
  it("catches a typo and a short IMEI", () => {
    expect(checkDeviceId("490154203237519", phone).ok).toBe(false);
    expect(checkDeviceId("12345", phone).ok).toBe(false);
  });
  it("lets the field stay empty", () => {
    expect(checkDeviceId("  ", phone)).toEqual({ ok: true, value: null });
  });
});

describe("i18n", () => {
  it("falls back to English and has every key in Pidgin", () => {
    expect(parseLang("xx")).toBe("en");
    expect(Object.keys(dict("pcm")).sort()).toEqual(Object.keys(dict("en")).sort());
  });
});
