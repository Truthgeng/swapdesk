import { describe, expect, it } from "vitest";
import { buildCustomModel, withCustomModel } from "../src/lib/custom-models";
import { biometricName, deviceWord, getPhone, groupOf, modelsFor, registerModels, shopHasModel, type PhoneModel } from "../src/lib/phones";

const ctx = { shopId: "abc123xyz", existing: [] as PhoneModel[], suffix: "q7k2" };
const nothing = { brand: "Nothing", name: "Phone (2)", kind: "phone", storages: [256, 128, 999], chip: "Snapdragon 8+ Gen 1", battery: "4700", mainCameraMp: "50", lenses: "2", fiveG: true, biometric: "face" };

describe("vendor's own models", () => {
  it("builds a model from the form", () => {
    const r = buildCustomModel(nothing, ctx);
    if ("error" in r) throw new Error(r.error);
    expect(r.model.id.startsWith("x-abc123-nothing-phone-2-")).toBe(true);
    expect(r.model.name).toBe("Nothing Phone (2)");
    expect(r.model.storages).toEqual([128, 256]);
    expect(r.model.batteryMah).toBe(4700);
    expect(biometricName(r.model)).toBe("Face unlock");
    expect(groupOf(r.model)).toBe("Nothing");
  });

  it("says what's missing and blocks built-in and repeated models", () => {
    expect(buildCustomModel({ ...nothing, storages: [] }, ctx)).toEqual({ error: "Tick at least one storage size." });
    expect("error" in buildCustomModel({ ...nothing, brand: "Apple", name: "iPhone 13" }, ctx)).toBe(true);
    const first = buildCustomModel(nothing, ctx);
    if ("error" in first) throw new Error(first.error);
    const again = buildCustomModel({ ...nothing, name: "phone (2)" }, { ...ctx, existing: [first.model] });
    expect(again).toEqual({ error: "You already added Nothing Phone (2)." });
  });

  it("groups other makers' tablets and laptops apart from iPad and MacBook", () => {
    const tab = buildCustomModel({ brand: "Lenovo", name: "Tab P12", kind: "tablet", storages: [128], battery: "38" }, ctx);
    const lap = buildCustomModel({ brand: "HP", name: "EliteBook 840 G8", kind: "laptop", storages: [512], biometric: "face" }, ctx);
    if ("error" in tab || "error" in lap) throw new Error("bad");
    expect(groupOf(tab.model)).toBe("Tablets");
    expect(deviceWord(tab.model)).toBe("tablet");
    expect(tab.model.batteryWh).toBe(38);
    expect(groupOf(lap.model)).toBe("Laptops");
    expect(lap.model.fiveG).toBe(false);
  });

  it("only lets a shop use its own models, and keeps removed ones for old quotes", () => {
    const r = buildCustomModel(nothing, ctx);
    if ("error" in r) throw new Error(r.error);
    const mine = withCustomModel(undefined, r.model);
    expect(shopHasModel(mine, r.model.id)).toBe(true);
    expect(shopHasModel(undefined, r.model.id)).toBe(false);
    expect(shopHasModel(undefined, "iphone-13")).toBe(true);
    expect(modelsFor(mine).some((m) => m.id === r.model.id)).toBe(true);
    const hidden = mine.map((m) => ({ ...m, hidden: true }));
    expect(shopHasModel(hidden, r.model.id)).toBe(false);
    expect(modelsFor(hidden).some((m) => m.id === r.model.id)).toBe(false);
    expect(getPhone(r.model.id)?.name).toBe("Nothing Phone (2)");
  });

  it("never lets a vendor model replace a built-in one", () => {
    registerModels([{ ...getPhone("iphone-13")!, name: "Fake" }]);
    expect(getPhone("iphone-13")?.name).toBe("iPhone 13");
  });
});
