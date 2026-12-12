"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, hashPin, startSession, verifyPin } from "@/lib/auth";
import { DEFAULT_RULES } from "@/lib/defaults";
import { normaliseWhatsapp, slugify } from "@/lib/ids";
import { getPhone } from "@/lib/phones";
import { DEDUCTION_KEYS, valueKey, type Deduction, type DeductionKey, type SwapRules } from "@/lib/quote";
import { getStore } from "@/lib/store";
import type { Grade, QuoteStatus } from "@/lib/types";
import { requireShop } from "@/lib/vendor";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const PIN_RE = /^\d{4,6}$/;

// Slow down PIN guessing a little.
const attempts = new Map<string, { n: number; until: number }>();

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const raw = str(f, "shop");
  const slug = raw.includes("/s/") ? raw.split("/s/")[1].split(/[/?#]/)[0] : slugify(raw);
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

export async function createShop(_: FormState, f: FormData): Promise<FormState> {
  const name = str(f, "name", 60);
  const whatsapp = normaliseWhatsapp(str(f, "whatsapp", 20));
  const city = str(f, "city", 40);
  const pin = str(f, "pin", 10);
  if (name.length < 2) return { error: "Enter your shop's name." };
  if (!whatsapp) return { error: "Enter a WhatsApp number, like 0803 123 4567." };
  if (!PIN_RE.test(pin)) return { error: "Pick a PIN of 4 to 6 digits." };
  const store = getStore();
  const base = slugify(`${name} ${city}`) || "shop";
  let slug = base;
  for (let i = 2; await store.getShopBySlug(slug); i++) slug = `${base}-${i}`;
  const shop = await store.createShop({
    slug,
    name,
    whatsapp,
    city,
    address: str(f, "address", 120),
    hours: "",
    mapUrl: null,
    quoteValidHours: 48,
    pinHash: hashPin(pin),
    rules: DEFAULT_RULES,
  });
  await startSession(shop.id);
  redirect("/vendor/rules?welcome=1");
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
  if (!mapUrl && str(f, "address")) {
    mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${str(f, "address")} ${str(f, "city")}`)}`;
  }
  await getStore().updateShop(shop.id, {
    name,
    whatsapp,
    address: str(f, "address", 120),
    city: str(f, "city", 40),
    hours: str(f, "hours", 60),
    mapUrl,
    quoteValidHours: hours,
    ...(newPin ? { pinHash: hashPin(newPin) } : {}),
  });
  revalidatePath("/vendor", "layout");
  return { ok: "Saved." };
}

const GRADES: Grade[] = ["new", "uk_used", "ng_used"];

export async function saveStock(_: FormState, f: FormData): Promise<FormState> {
  const shop = await requireShop();
  const model = getPhone(str(f, "modelId"));
  const storageGb = Number(str(f, "storageGb"));
  const grade = str(f, "grade") as Grade;
  const price = Math.round(Number(str(f, "price").replace(/[^\d]/g, "")));
  const batteryRaw = str(f, "batteryHealth");
  const battery = batteryRaw === "" ? null : Math.round(Number(batteryRaw));
  if (!model) return { error: "Pick the phone model." };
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
    photoUrl: null,
    status: "available" as const,
  };
  const store = getStore();
  const id = str(f, "id");
  if (id) {
    const existing = await store.getStock(id);
    if (!existing || existing.shopId !== shop.id) return { error: "That phone isn't in your stock." };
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
  await getStore().updateQuoteStatus(q.id, status);
  // The phone left the shop, so take it off the shop page.
  if (status === "done" && q.stockId) await getStore().updateStock(q.stockId, { status: "sold" });
  revalidatePath("/vendor", "layout");
}

export async function saveRules(input: SwapRules): Promise<{ ok: boolean; error?: string }> {
  const shop = await requireShop();
  const values: Record<string, number> = {};
  for (const [key, v] of Object.entries(input.values ?? {})) {
    const [id, gb] = key.split(":");
    const m = getPhone(id);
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
  await getStore().updateShop(shop.id, { rules: { values, deductions, floorPercent, roundTo } });
  revalidatePath("/vendor/rules");
  return { ok: true };
}
