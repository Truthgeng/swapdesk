import { describe, expect, it } from "vitest";
import { MARKET_VALUES, SOURCED, missingMarketValues } from "../src/lib/market";
import { PHONES } from "../src/lib/phones";
import { valueKey } from "../src/lib/quote";

describe("starting market prices", () => {
  it("prices every model at every storage", () => {
    for (const m of PHONES) for (const gb of m.storages) expect(MARKET_VALUES[valueKey(m.id, gb)], `${m.id} ${gb}`).toBeGreaterThan(0);
  });
  it("keeps the sourced figures exactly", () => {
    for (const [m, s, v] of SOURCED) expect(MARKET_VALUES[valueKey(m, s)]).toBe(v);
  });
  it("never prices more storage lower", () => {
    for (const m of PHONES) {
      const vs = m.storages.map((gb) => MARKET_VALUES[valueKey(m.id, gb)]);
      for (let i = 1; i < vs.length; i++) expect(vs[i], m.id).toBeGreaterThanOrEqual(vs[i - 1]);
    }
  });
  it("fills only what a shop hasn't priced", () => {
    const own = { [valueKey("iphone-13", 128)]: 999_000 };
    const add = missingMarketValues(own);
    expect(add[valueKey("iphone-13", 128)]).toBeUndefined();
    expect(add[valueKey("iphone-13", 256)]).toBeGreaterThan(0);
  });
});
