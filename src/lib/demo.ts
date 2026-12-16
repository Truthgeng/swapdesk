import "server-only";
import { hashPin } from "./auth";
import { DEFAULT_RULES } from "./defaults";
import { MARKET_PRICES_AS_OF, MARKET_VALUES } from "./market";
import type { SwapRules } from "./quote";
import { getStore } from "./store";
import { normaliseWhatsapp } from "./ids";
import { DEMO_LOGO } from "./logo";
import type { NewStock, Shop } from "./types";

// A made-up Asaba gadget shop so the app can be tried without signing up.
// Prices are sample figures. Swap them for a real vendor's numbers before the demo.
export const DEMO_SLUG = "two-truths-shop";
export const DEMO_NAME = "Two Truths Shop";
// Links the sample shop had before. They still lead to it, and no new shop can take them.
export const OLD_DEMO_SLUGS = ["nnebisi-gadget-hub"];

// The slug a typed shop name or link points to, with old sample shop links mapped to the new one.
export const currentSlug = (slug: string) => (OLD_DEMO_SLUGS.includes(slug) ? DEMO_SLUG : slug);
export const isReservedSlug = (slug: string) => slug === DEMO_SLUG || OLD_DEMO_SLUGS.includes(slug);
export const DEMO_PIN = "2468";

// What the sample shop pays for a clean device: the same starting market prices a new
// shop gets (src/lib/market.ts). The sourced figures there came from this shop first.
export const DEMO_PRICES_AS_OF = MARKET_PRICES_AS_OF;

export const DEMO_RULES: SwapRules = {
  ...DEFAULT_RULES,
  logo: DEMO_LOGO,
  pricesAsOf: DEMO_PRICES_AS_OF,
  values: MARKET_VALUES,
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
    let existing = await store.getShopBySlug(DEMO_SLUG);
    if (!existing) {
      // The sample shop used to live at an older link. Move it, with its stock and quotes, to the new one.
      for (const old of OLD_DEMO_SLUGS) {
        const prev = await store.getShopBySlug(old);
        if (!prev) continue;
        await store.updateShop(prev.id, { slug: DEMO_SLUG, name: DEMO_NAME });
        existing = { ...prev, slug: DEMO_SLUG, name: DEMO_NAME };
        break;
      }
    }
    if (existing) {
      // DEMO_WHATSAPP can be set after the sample shop was made. Keep the shop in step with it.
      const wanted = normaliseWhatsapp(process.env.DEMO_WHATSAPP ?? "");
      let shop = existing;
      if (!shop.rules.logo) {
        // The sample shop's logo, added after the shop was made.
        const rules = { ...shop.rules, logo: DEMO_LOGO };
        await store.updateShop(shop.id, { rules });
        shop = { ...shop, rules };
      }
      if (wanted && wanted !== existing.whatsapp) {
        await store.updateShop(existing.id, { whatsapp: wanted });
        shop = { ...shop, whatsapp: wanted };
      }
      return refreshPrices(await addGadgets(shop));
    }
    let shop: Shop;
    try {
      shop = await store.createShop({
        slug: DEMO_SLUG,
        name: DEMO_NAME,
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
