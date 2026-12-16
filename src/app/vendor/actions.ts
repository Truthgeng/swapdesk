"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, hashPin, newRecoveryCode, startSession, verifyPin, verifyRecoveryCode, withNewPin, withRecoveryCode } from "@/lib/auth";
import { currentSlug, DEMO_PIN, DEMO_SLUG, isReservedSlug } from "@/lib/demo";
import { DEFAULT_RULES } from "@/lib/defaults";
import { MARKET_PRICES_AS_OF, MARKET_VALUES, missingMarketValues } from "@/lib/market";
import { normaliseWhatsapp, quoteCode, slugify } from "@/lib/ids";
import { getPhone, shopHasModel } from "@/lib/phones";
import { checkDeviceId } from "@/lib/imei";
import { buildCustomModel, withCustomModel } from "@/lib/custom-models";
import { DEDUCTION_KEYS, valueKey, type Deduction, type DeductionKey, type SwapRules } from "@/lib/quote";
import { parseStockPhotoPath } from "@/lib/photos";
import { getStore } from "@/lib/store";
import { quoteKind, type Grade, type QuoteStatus } from "@/lib/types";
import { requireShop } from "@/lib/vendor";

// code: a recovery code to show once, right after it is made.
export type FormState = { error?: string; ok?: string; code?: string } | undefined;

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const PIN_RE = /^\d{4,6}$/;

// Slow down PIN guessing a little.
const attempts = new Map<string, { n: number; until: number }>();

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const raw = str(f, "shop");
  const slug = currentSlug(raw.includes("/s/") ? raw.split("/s/")[1].split(/[/?#]/)[0] : slugify(raw));
  const pin = str(f, "pin", 10);
  const a = attempts.get(slug);
  if (a && a.until > Date.now()) return { error: "Too many wrong PINs. Wait a minute and try again." };
  const shop = slug ? await getStore().getShopBySlug(slug) : null;
  if (!shop || !verifyPin(pin, shop.pinHash)) {
    const n = (a?.n ?? 0) + 1;
    attempts.set(slug, { n, until: n >= 5 ? Date.now() + 60_000 : 0 });
    return { error: "That shop link and PIN don't match." };
  }
  attempts.delete(slug);
  await startSession(shop.id);
  redirect("/vendor");
}

export async function logout() {
  await endSession();
  redirect("/vendor/login");
}

// A vendor who forgot their PIN sets a new one with the recovery code they saved
// at sign-up. The code works once: a fresh one is shown after the reset.
const resetAttempts = new Map<string, { n: number; until: number }>();

export async function resetPin(_: FormState, f: FormData): Promise<FormState> {
  const raw = str(f, "shop");
  const slug = currentSlug(raw.includes("/s/") ? raw.split("/s/")[1].split(/[/?#]/)[0] : slugify(raw));
  const code = str(f, "code", 30);
  const pin = str(f, "pin", 10);
  if (!PIN_RE.test(pin)) return { error: "Pick a new PIN of 4 to 6 digits." };
  if (slug === DEMO_SLUG) return { error: `The sample shop's PIN is ${DEMO_PIN}. You can log in with it.` };
  const a = resetAttempts.get(slug);
  if (a && a.until > Date.now()) return { error: "Too many wrong codes. Wait 10 minutes and try again." };
  const shop = slug ? await getStore().getShopBySlug(slug) : null;
  if (!shop || !verifyRecoveryCode(code, shop.pinHash)) {
    const n = (a?.n ?? 0) + 1;
    resetAttempts.set(slug, { n, until: n >= 5 ? Date.now() + 600_000 : 0 });
    return { error: "That shop and recovery code don't match. Check the code you saved when you set up your shop." };
  }
  resetAttempts.delete(slug);
  const next = newRecoveryCode();
  await getStore().updateShop(shop.id, { pinHash: withRecoveryCode(hashPin(pin), next) });
  await startSession(shop.id);
  return { ok: "Your new PIN is set.", code: next };
}

// Makes a new recovery code from the Shop tab. The old code stops working.
export async function makeRecoveryCode(): Promise<FormState> {
  const shop = await requireShop();
  if (shop.slug === DEMO_SLUG) return { error: `The sample shop keeps PIN ${DEMO_PIN}, so it has no recovery code.` };
  const code = newRecoveryCode();
  await getStore().updateShop(shop.id, { pinHash: withRecoveryCode(shop.pinHash, code) });
  revalidatePath("/vendor", "layout");
  return { ok: "New code made. Your old code no longer works.", code };
}

// Ticks "Share your link" on the first-run checklist.
export async function markShared(): Promise<void> {
  const shop = await requireShop();
  if (shop.rules.sharedAt) return;
  await getStore().updateShop(shop.id, { rules: { ...shop.rules, sharedAt: new Date().toISOString() } });
  revalidatePath("/vendor");
}

export async function createShop(_: FormState, f: FormData): Promise<FormState> {
  const name = str(f, "name", 60);
  const whatsapp = normaliseWhatsapp(str(f, "whatsapp", 20));
  const city = str(f, "city", 40);
  const pin = str(f, "pin", 10);
  if (name.length < 2) return { error: "Enter your shop's name." };
  if (!whatsapp) return { error: "Enter a WhatsApp number, like 0803 123 4567." };
  if (!PIN_RE.test(pin)) return { error: "Pick a PIN of 4 to 6 digits." };
  const store = getStore();
  const code = newRecoveryCode();
  const base = slugify(`${name} ${city}`) || "shop";
  let slug = base;
  for (let i = 2; isReservedSlug(slug) || (await store.getShopBySlug(slug)); i++) slug = `${base}-${i}`;
  const shop = await store.createShop({
    slug,
    name,
    whatsapp,
    city,
    address: str(f, "address", 120),
    hours: "",
    mapUrl: null,
    quoteValidHours: 48,
    pinHash: withRecoveryCode(hashPin(pin), code),
    // Starts with today's market trade-in prices, which the vendor checks and edits.
    rules: { ...DEFAULT_RULES, values: { ...MARKET_VALUES }, marketAsOf: MARKET_PRICES_AS_OF },
  });
  await startSession(shop.id);
  // The form shows the recovery code once, then sends the vendor on to set prices.
  return { ok: "Your shop is ready.", code };
}

export async function saveSettings(_: FormState, f: FormData): Promise<FormState> {
  const shop = await requireShop();
  const name = str(f, "name", 60);
  const whatsapp = normaliseWhatsapp(str(f, "whatsapp", 20));
  const hours = Number(str(f, "quoteValidHours", 4));
  let mapUrl: string | null = str(f, "mapUrl", 300) || null;
  if (name.length < 2) return { error: "Enter your shop's name." };
  if (!whatsapp) return { error: "Enter a WhatsApp number, like 0803 123 4567." };
  if (!Number.isInteger(hours) || hours < 1 || hours > 720) return { error: "Quotes can stay valid for 1 to 720 hours." };
  if (mapUrl && !/^https:\/\//.test(mapUrl)) return { error: "The map link should start with https://" };
  const newPin = str(f, "newPin", 10);
  if (newPin && !PIN_RE.test(newPin)) return { error: "A new PIN must be 4 to 6 digits." };
  if (newPin && shop.slug === DEMO_SLUG) return { error: `The sample shop keeps PIN ${DEMO_PIN} so everyone can try it.` };
  if (!mapUrl && str(f, "address")) {
    mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${str(f, "address")} ${str(f, "city")}`)}`;
  }
  await getStore().updateShop(shop.id, {
    // The sample shop keeps its name so the demo stays the same for everyone.
    name: shop.slug === DEMO_SLUG ? shop.name : name,
    whatsapp,
    address: str(f, "address", 120),
    city: str(f, "city", 40),
    hours: str(f, "hours", 60),
    mapUrl,
    quoteValidHours: hours,
    ...(newPin ? { pinHash: withNewPin(shop.pinHash, newPin) } : {}),
  });
  revalidatePath("/vendor", "layout");
  return { ok: "Saved." };
}

// The shop's logo. The picture is uploaded first, like a stock photo, and its address saved here.
export async function saveLogo(url: string): Promise<FormState> {
  const shop = await requireShop();
  if (shop.slug === DEMO_SLUG) return { error: "The sample shop keeps its logo. Make your own shop to add yours." };
  const logo = parseStockPhotoPath(String(url ?? ""), shop.id);
  if (!logo) return { error: "That picture didn't upload. Try again." };
  await getStore().updateShop(shop.id, { rules: { ...shop.rules, logo } });
  revalidatePath("/vendor", "layout");
  return { ok: "Logo saved." };
}

export async function removeLogo(): Promise<FormState> {
  const shop = await requireShop();
  if (shop.slug === DEMO_SLUG) return { error: "The sample shop keeps its logo. Make your own shop to add yours." };
  const rules = { ...shop.rules };
  delete rules.logo;
  await getStore().updateShop(shop.id, { rules });
  revalidatePath("/vendor", "layout");
  return { ok: "Logo removed. Your initials show instead." };
}

// A model that isn't on the built-in list, added by the vendor for their own shop.
export async function saveCustomModel(_: FormState, f: FormData): Promise<FormState> {
  const shop = await requireShop();
  if (shop.slug === DEMO_SLUG) return { error: "The sample shop can't add models. Make your own shop to try this." };
  const built = buildCustomModel(
    {
      id: str(f, "id", 80) || undefined,
      brand: str(f, "brand", 40),
      name: str(f, "name", 60),
      kind: str(f, "kind", 10),
      storages: f.getAll("storages").map((v) => Number(v)),
      year: str(f, "year", 6),
      display: str(f, "display", 60),
      chip: str(f, "chip", 60),
      ramGb: str(f, "ramGb", 6),
      mainCameraMp: str(f, "mainCameraMp", 6),
      lenses: str(f, "lenses", 3),
      battery: str(f, "battery", 8),
      fiveG: str(f, "fiveG") === "on",
      biometric: str(f, "biometric", 12),
    },
    { shopId: shop.id, existing: shop.rules.customModels ?? [], suffix: quoteCode(4).toLowerCase() },
  );
  if ("error" in built) return { error: built.error };
  const customModels = withCustomModel(shop.rules.customModels, built.model);
  await getStore().updateShop(shop.id, { rules: { ...shop.rules, customModels } });
  revalidatePath("/vendor", "layout");
  // Straight to pricing it, or back to the stock form with it picked.
  const next = str(f, "next", 10);
  if (next === "stock") redirect(`/vendor/stock/new?model=${encodeURIComponent(built.model.id)}`);
  redirect(`/vendor/rules?q=${encodeURIComponent(built.model.name)}&added=1`);
}

// Takes a vendor's own model off their lists. It stays on the shop, hidden, so quotes
// already sent with it still show its specs.
export async function removeCustomModel(f: FormData) {
  const shop = await requireShop();
  const id = str(f, "id", 80);
  const list = shop.rules.customModels ?? [];
  if (!list.some((m) => m.id === id && !m.hidden)) redirect("/vendor/models");
  const stock = await getStore().listStock(shop.id);
  if (stock.some((it) => it.modelId === id)) redirect(`/vendor/models?inuse=${encodeURIComponent(id)}`);
  const values = Object.fromEntries(Object.entries(shop.rules.values).filter(([k]) => !k.startsWith(`${id}:`)));
  const customModels = list.map((m) => (m.id === id ? { ...m, hidden: true } : m));
  await getStore().updateShop(shop.id, { rules: { ...shop.rules, values, customModels } });
  revalidatePath("/vendor", "layout");
  redirect("/vendor/models?removed=1");
}

const GRADES: Grade[] = ["new", "uk_used", "ng_used"];

export async function saveStock(_: FormState, f: FormData): Promise<FormState> {
  const shop = await requireShop();
  const modelId = str(f, "modelId");
  const model = shopHasModel(shop.rules.customModels, modelId) ? getPhone(modelId) : undefined;
  const storageGb = Number(str(f, "storageGb"));
  const grade = str(f, "grade") as Grade;
  const price = Math.round(Number(str(f, "price").replace(/[^\d]/g, "")));
  const batteryRaw = str(f, "batteryHealth");
  const battery = batteryRaw === "" ? null : Math.round(Number(batteryRaw));
  if (!model) return { error: "Pick the model." };
  if (!model.storages.includes(storageGb)) return { error: "Pick the storage size." };
  if (!GRADES.includes(grade)) return { error: "Pick the condition." };
  if (!(price > 0)) return { error: "Enter the price in naira." };
  if (battery !== null && !(battery >= 1 && battery <= 100)) return { error: "Battery health is a % from 1 to 100." };
  const data = {
    shopId: shop.id,
    modelId: model.id,
    storageGb,
    grade,
    price,
    batteryHealth: grade === "new" ? 100 : battery,
    colour: str(f, "colour", 40),
    note: str(f, "note", 140),
    photoUrl: parseStockPhotoPath(str(f, "photoUrl", 120), shop.id),
    status: "available" as const,
  };
  const store = getStore();
  const id = str(f, "id");
  if (id) {
    const existing = await store.getStock(id);
    if (!existing || existing.shopId !== shop.id) return { error: "That item isn't in your stock." };
    await store.updateStock(id, { ...data, status: existing.status });
  } else {
    await store.createStock(data);
  }
  redirect("/vendor/stock");
}

async function ownStock(id: string) {
  const shop = await requireShop();
  const item = await getStore().getStock(id);
  if (!item || item.shopId !== shop.id) throw new Error("Not your stock");
  return item;
}

export async function setStockStatus(f: FormData) {
  const item = await ownStock(str(f, "id"));
  await getStore().updateStock(item.id, { status: str(f, "status") === "sold" ? "sold" : "available" });
  revalidatePath("/vendor/stock");
}

export async function deleteStock(f: FormData) {
  const item = await ownStock(str(f, "id"));
  await getStore().deleteStock(item.id);
  redirect("/vendor/stock");
}

const STATUSES: QuoteStatus[] = ["sent", "came_in", "done", "cancelled"];

export async function setQuoteStatus(f: FormData) {
  const shop = await requireShop();
  const q = await getStore().getQuote(str(f, "id"));
  const status = str(f, "status") as QuoteStatus;
  if (!q || q.shopId !== shop.id || !STATUSES.includes(status)) return;
  if (status === "done") {
    // The IMEI or serial of the device the customer takes home goes on the receipt.
    let newImei: string | null = null;
    if (quoteKind(q) === "swap" && q.snapshot.newPhone) {
      const id = checkDeviceId(str(f, "newImei", 30), getPhone(q.snapshot.newPhone.modelId));
      if (!id.ok) redirect(`/vendor?imeiError=${q.id}&show=${str(f, "show", 10)}`);
      newImei = id.value;
    }
    await getStore().updateQuoteSnapshot(q.id, { ...q.snapshot, receipt: { newImei, doneAt: new Date().toISOString() } });
  }
  await getStore().updateQuoteStatus(q.id, status);
  // The phone left the shop, so take it off the shop page.
  if (status === "done" && q.stockId) await getStore().updateStock(q.stockId, { status: "sold" });
  revalidatePath("/vendor", "layout");
}

// Move every swap price, every stock price, or both, by a percentage. Rounded to the nearest ₦1,000.
export async function adjustPrices(_: FormState, f: FormData): Promise<FormState> {
  const shop = await requireShop();
  const pct = Number(str(f, "percent", 6));
  const dir = str(f, "direction") === "down" ? -1 : 1;
  const target = str(f, "target");
  if (!Number.isFinite(pct) || pct <= 0 || pct > 50) return { error: "Enter a percent from 0.5 to 50." };
  if (!["swap", "stock", "both"].includes(target)) return { error: "Pick which prices to move." };
  const factor = 1 + (dir * pct) / 100;
  const move = (n: number) => Math.max(1000, Math.round((n * factor) / 1000) * 1000);
  const store = getStore();
  let swaps = 0;
  let items = 0;
  if (target !== "stock") {
    const values = Object.fromEntries(Object.entries(shop.rules.values).map(([k, v]) => [k, move(v)]));
    swaps = Object.keys(values).length;
    await store.updateShop(shop.id, { rules: { ...shop.rules, values, movedAt: new Date().toISOString() } });
  }
  if (target !== "swap") {
    const stock = await store.listStock(shop.id);
    for (const it of stock) await store.updateStock(it.id, { price: move(it.price) });
    items = stock.length;
  }
  revalidatePath("/vendor", "layout");
  const what = [swaps ? `${swaps} swap ${swaps === 1 ? "price" : "prices"}` : "", items ? `${items} stock ${items === 1 ? "price" : "prices"}` : ""].filter(Boolean).join(" and ");
  return { ok: what ? `Moved ${what} ${dir > 0 ? "up" : "down"} ${pct}%. Quotes already sent keep their old price.` : "There were no prices to move." };
}

export async function saveRules(input: SwapRules): Promise<{ ok: boolean; error?: string }> {
  const shop = await requireShop();
  const values: Record<string, number> = {};
  for (const [key, v] of Object.entries(input.values ?? {})) {
    const [id, gb] = key.split(":");
    const m = shopHasModel(shop.rules.customModels, id) ? getPhone(id) : undefined;
    const n = Math.round(Number(v));
    if (m && m.storages.includes(Number(gb)) && n > 0 && n < 100_000_000) values[valueKey(id, Number(gb))] = n;
  }
  const deductions: Partial<Record<DeductionKey, Deduction>> = {};
  for (const k of DEDUCTION_KEYS) {
    const d = input.deductions?.[k];
    if (!d) continue;
    const value = Math.max(0, Number(d.value) || 0);
    if (d.kind === "percent" && value > 100) return { ok: false, error: "A % deduction can't be more than 100." };
    deductions[k] = { kind: d.kind === "percent" ? "percent" : "amount", value };
  }
  const floorPercent = Math.min(100, Math.max(0, Number(input.floorPercent) || 0));
  const roundTo = [1, 1000, 5000, 10000].includes(Number(input.roundTo)) ? Number(input.roundTo) : 5000;
  const buysForCash = input.buysForCash !== false;
  const cashPercent = Math.min(100, Math.max(1, Math.round(Number(input.cashPercent) || 90)));
  const keep = { pricesAsOf: shop.rules.pricesAsOf, sharedAt: shop.rules.sharedAt, marketAsOf: shop.rules.marketAsOf, customModels: shop.rules.customModels, movedAt: shop.rules.movedAt, logo: shop.rules.logo };
  const kept = Object.fromEntries(Object.entries(keep).filter(([, v]) => v));
  const pricesCheckedAt = shop.rules.pricesCheckedAt ?? new Date().toISOString();
  await getStore().updateShop(shop.id, { rules: { ...kept, pricesCheckedAt, values, deductions, floorPercent, roundTo, buysForCash, cashPercent } });
  revalidatePath("/vendor/rules");
  return { ok: true };
}

// Fills the models and storages a shop hasn't priced with today's market prices.
// Prices the vendor already set are left as they are.
export async function fillMarketPrices(): Promise<FormState> {
  const shop = await requireShop();
  if (shop.slug === DEMO_SLUG) return { error: "The sample shop already has market prices." };
  const add = missingMarketValues(shop.rules.values);
  const n = Object.keys(add).length;
  if (n === 0) return { ok: "Every model already has a price." };
  // A shop that priced models before had already checked its prices.
  const hadPrices = Object.values(shop.rules.values).some((v) => v > 0);
  const pricesCheckedAt = shop.rules.pricesCheckedAt ?? (hadPrices ? new Date().toISOString() : undefined);
  const rules = { ...shop.rules, values: { ...shop.rules.values, ...add }, marketAsOf: shop.rules.marketAsOf ?? MARKET_PRICES_AS_OF, ...(pricesCheckedAt ? { pricesCheckedAt } : {}) };
  await getStore().updateShop(shop.id, { rules });
  revalidatePath("/vendor");
  // The fill card goes away once nothing is missing, so the rules page says what happened.
  redirect(`/vendor/rules?filled=${n}`);
}
