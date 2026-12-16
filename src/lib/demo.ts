import "server-only";
import { hashPin } from "./auth";
import { DEFAULT_RULES } from "./defaults";
import { valueKey, type SwapRules } from "./quote";
import { getStore } from "./store";
import { normaliseWhatsapp } from "./ids";
import type { NewStock, Shop } from "./types";

// A made-up Asaba gadget shop so the app can be tried without signing up.
// Prices are sample figures. Swap them for a real vendor's numbers before the demo.
export const DEMO_SLUG = "nnebisi-gadget-hub";
export const DEMO_PIN = "2468";

// What the sample shop pays for a clean device, in naira, as of Dec 16 2026.
// iPhone 11 to 16: Ziggatech's published trade-in values ("up to", flawless, largest storage),
// a little lower for smaller storage. Samsung: about 60% of the UK used prices listed by
// 360 Gadgets Africa. The rest are estimates in line with those. Sources are in docs/WRITEUP.md.
export const DEMO_PRICES_AS_OF = "2026-12-16";
const values: [string, number, number][] = [
  ["iphone-xr", 64, 95_000],
  ["iphone-xr", 128, 105_000],
  ["iphone-11", 64, 130_000],
  ["iphone-11", 128, 140_000],
  ["iphone-11-pro-max", 64, 175_000],
  ["iphone-11-pro-max", 256, 195_000],
  ["iphone-12", 64, 160_000],
  ["iphone-12", 128, 170_000],
  ["iphone-12-pro-max", 128, 280_000],
  ["iphone-12-pro-max", 256, 295_000],
  ["iphone-13", 128, 240_000],
  ["iphone-13-pro", 128, 355_000],
  ["iphone-13-pro-max", 128, 380_000],
  ["iphone-13-pro-max", 256, 395_000],
  ["iphone-14", 128, 310_000],
  ["iphone-14-pro-max", 128, 555_000],
  ["iphone-14-pro-max", 256, 570_000],
  ["iphone-15", 128, 405_000],
  ["iphone-15-pro-max", 256, 665_000],
  ["iphone-16", 128, 565_000],
  ["galaxy-s21-ultra", 256, 190_000],
  ["galaxy-s22-ultra", 256, 260_000],
  ["galaxy-s23-ultra", 256, 370_000],
  ["galaxy-s24-ultra", 256, 600_000],
  ["tecno-camon-20-pro", 256, 90_000],
  ["infinix-note-30", 256, 75_000],
  ["ipad-9", 64, 150_000],
  ["ipad-10", 64, 230_000],
  ["ipad-air-5", 64, 330_000],
  ["ipad-pro-11-m2", 128, 620_000],
  ["macbook-air-m1", 256, 480_000],
  ["macbook-air-13-m2", 256, 650_000],
  ["macbook-pro-13-m1", 256, 500_000],
  ["macbook-pro-14-m1-pro", 512, 900_000],
];

export const DEMO_RULES: SwapRules = {
  ...DEFAULT_RULES,
  pricesAsOf: DEMO_PRICES_AS_OF,
  values: Object.fromEntries(values.map(([m, s, v]) => [valueKey(m, s), v])),
};

const stock: Omit<NewStock, "shopId">[] = [
  { modelId: "iphone-16-pro-max", storageGb: 256, colour: "Desert Titanium", grade: "new", batteryHealth: 100, price: 1_390_000, photoUrl: null, note: "Sealed, 1 year Apple warranty", status: "available" },
  { modelId: "iphone-15-pro-max", storageGb: 256, colour: "Natural Titanium", grade: "uk_used", batteryHealth: 94, price: 950_000, photoUrl: null, note: "No scratches, with box", status: "available" },
  { modelId: "iphone-14-pro-max", storageGb: 256, colour: "Deep Purple", grade: "uk_used", batteryHealth: 90, price: 820_000, photoUrl: null, note: "", status: "available" },
  { modelId: "galaxy-s24-ultra", storageGb: 256, colour: "Titanium Gray", grade: "uk_used", batteryHealth: null, price: 980_000, photoUrl: null, note: "With S Pen", status: "available" },
  { modelId: "iphone-13-pro-max", storageGb: 256, colour: "Sierra Blue", grade: "uk_used", batteryHealth: 86, price: 660_000, photoUrl: null, note: "", status: "available" },
  { modelId: "galaxy-s23-ultra", storageGb: 256, colour: "Phantom Black", grade: "uk_used", batteryHealth: null, price: 620_000, photoUrl: null, note: "", status: "available" },
  { modelId: "iphone-13", storageGb: 128, colour: "Midnight", grade: "uk_used", batteryHealth: 88, price: 395_000, photoUrl: null, note: "Face ID works, clean body", status: "available" },
  { modelId: "iphone-12", storageGb: 128, colour: "Blue", grade: "uk_used", batteryHealth: 85, price: 320_000, photoUrl: null, note: "", status: "available" },
  { modelId: "tecno-spark-20-pro", storageGb: 256, colour: "Moonlit Black", grade: "new", batteryHealth: 100, price: 299_000, photoUrl: null, note: "Sealed", status: "available" },
  ...gadgetStock(),
];

// iPads and MacBooks, added after the first demo shop was made.
function gadgetStock(): Omit<NewStock, "shopId">[] {
  return [
    { modelId: "macbook-air-13-m3", storageGb: 256, colour: "Midnight", grade: "new", batteryHealth: 100, price: 2_050_000, photoUrl: null, note: "Sealed, with charger", status: "available" },
    { modelId: "ipad-pro-11-m4", storageGb: 256, colour: "Space Black", grade: "new", batteryHealth: 100, price: 2_050_000, photoUrl: null, note: "Sealed", status: "available" },
    { modelId: "macbook-pro-14-m3", storageGb: 512, colour: "Silver", grade: "uk_used", batteryHealth: 93, price: 1_300_000, photoUrl: null, note: "", status: "available" },
    { modelId: "ipad-air-11-m2", storageGb: 128, colour: "Blue", grade: "uk_used", batteryHealth: 95, price: 850_000, photoUrl: null, note: "", status: "available" },
  ];
}

// Brings a sample shop made before iPads and MacBooks were added up to date.
// Only adds what is missing, so a vendor's own edits are kept.
let gadgetsChecked = false;

async function addGadgets(shop: Shop): Promise<Shop> {
  if (gadgetsChecked) return shop;
  const store = getStore();
  const missing = Object.entries(DEMO_RULES.values).filter(([k]) => !(k in shop.rules.values));
  let next = shop;
  if (missing.length > 0) {
    const rules = { ...shop.rules, values: { ...shop.rules.values, ...Object.fromEntries(missing) } };
    await store.updateShop(shop.id, { rules });
    next = { ...shop, rules };
  }
  const have = new Set((await store.listStock(shop.id, { includeSold: true })).map((i) => i.modelId));
  if (!gadgetStock().some((g) => have.has(g.modelId))) {
    for (const g of gadgetStock()) await store.createStock({ ...g, shopId: shop.id });
  }
  gadgetsChecked = true;
  return next;
}

// Moves a sample shop made with the first placeholder prices onto the market prices above.
// Runs once per price set (rules.pricesAsOf). Items the vendor added themselves are left alone.
async function refreshPrices(shop: Shop): Promise<Shop> {
  if (shop.rules.pricesAsOf === DEMO_PRICES_AS_OF) return shop;
  const store = getStore();
  const rules = { ...shop.rules, values: { ...shop.rules.values, ...DEMO_RULES.values }, pricesAsOf: DEMO_PRICES_AS_OF };
  const renamed: Record<string, string> = { "tecno-camon-30-pro:512": "tecno-spark-20-pro:256" };
  for (const item of await store.listStock(shop.id, { includeSold: true })) {
    const key = renamed[`${item.modelId}:${item.storageGb}`] ?? `${item.modelId}:${item.storageGb}`;
    const d = stock.find((s) => `${s.modelId}:${s.storageGb}` === key);
    if (!d) continue;
    await store.updateStock(item.id, { modelId: d.modelId, storageGb: d.storageGb, colour: d.colour, grade: d.grade, batteryHealth: d.batteryHealth, price: d.price, note: d.note });
  }
  await store.updateShop(shop.id, { rules });
  return { ...shop, rules };
}

// Accepts 0803..., +234 803... or 234803... in the env var.
function demoWhatsapp(): string {
  return normaliseWhatsapp(process.env.DEMO_WHATSAPP ?? "") ?? "2348000000000";
}

let pending: Promise<Shop> | null = null;

export function ensureDemoShop(): Promise<Shop> {
  pending ??= (async () => {
    const store = getStore();
    const existing = await store.getShopBySlug(DEMO_SLUG);
    if (existing) {
      // DEMO_WHATSAPP can be set after the sample shop was made. Keep the shop in step with it.
      const wanted = normaliseWhatsapp(process.env.DEMO_WHATSAPP ?? "");
      let shop = existing;
      if (wanted && wanted !== existing.whatsapp) {
        await store.updateShop(existing.id, { whatsapp: wanted });
        shop = { ...existing, whatsapp: wanted };
      }
      return refreshPrices(await addGadgets(shop));
    }
    let shop: Shop;
    try {
      shop = await store.createShop({
        slug: DEMO_SLUG,
        name: "Nnebisi Gadget Hub",
        whatsapp: demoWhatsapp(),
        address: "Shop 12, Nnebisi Road, Asaba",
        city: "Asaba",
        hours: "Mon to Sat, 9am to 7pm",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=Nnebisi+Road+Asaba",
        quoteValidHours: 48,
        pinHash: hashPin(DEMO_PIN),
        rules: DEMO_RULES,
      });
    } catch (e) {
      // Another request is creating the sample shop at the same moment. Wait for it.
      for (let i = 0; i < 6; i++) {
        const again = await store.getShopBySlug(DEMO_SLUG);
        if (again) return again;
        await new Promise((r) => setTimeout(r, 400));
      }
      throw e;
    }
    for (const s of stock) await store.createStock({ ...s, shopId: shop.id });
    return shop;
  })().finally(() => {
    pending = null;
  });
  return pending;
}
