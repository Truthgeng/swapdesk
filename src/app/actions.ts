"use server";

import { randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { computeCashOffer, computeQuote, valueKey, type BodyCondition, type CustomerPhone, type ScreenCondition } from "@/lib/quote";
import { getPhone, shopHasModel } from "@/lib/phones";
import type { PhoneModel } from "@/lib/phones";
import { getStore } from "@/lib/store";
import { quoteCode } from "@/lib/ids";
import { checkDeviceId } from "@/lib/imei";
import { photoToken, senderTag } from "@/lib/auth";
import { spamCheck } from "@/lib/spam";

const SCREENS: ScreenCondition[] = ["perfect", "scratches", "cracked", "replaced"];
const BODIES: BodyCondition[] = ["clean", "dents", "cracked_back"];

function cleanPhone(input: unknown, custom: PhoneModel[] | undefined): CustomerPhone | { error: string } | null {
  if (!input || typeof input !== "object") return null;
  const p = input as Record<string, unknown>;
  // Only built-in models and the ones this shop added itself.
  const model = typeof p.modelId === "string" && shopHasModel(custom, p.modelId) ? getPhone(p.modelId) : undefined;
  if (!model) return null;
  const storageGb = Number(p.storageGb);
  if (!model.storages.includes(storageGb)) return null;
  let batteryHealth: number | null = null;
  if (p.batteryHealth !== null && p.batteryHealth !== undefined && p.batteryHealth !== "") {
    const b = Math.round(Number(p.batteryHealth));
    if (!Number.isFinite(b) || b < 1 || b > 100) return null;
    batteryHealth = b;
  }
  if (!SCREENS.includes(p.screen as ScreenCondition) || !BODIES.includes(p.body as BodyCondition)) return null;
  const id = checkDeviceId(p.imei, model);
  if (!id.ok) return { error: id.error };
  return {
    modelId: model.id,
    storageGb,
    batteryHealth,
    biometricWorks: p.biometricWorks === true,
    screen: p.screen as ScreenCondition,
    body: p.body as BodyCondition,
    accountRemoved: p.accountRemoved === true,
    repaired: p.repaired === true,
    hasBox: p.hasBox === true,
    imei: id.value,
  };
}

// Spam guard: see lib/spam.ts for the limits.
async function sender() {
  const jar = await cookies();
  let device = jar.get("sd_dev")?.value ?? "";
  if (!/^[a-f0-9]{32}$/.test(device)) {
    device = randomBytes(16).toString("hex");
    jar.set("sd_dev", device, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86_400 });
  }
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  return { d: senderTag("device", device), n: senderTag("net", ip) };
}

export type CreateQuoteResult = { ok: true; id: string; uploadToken: string } | { ok: false; error: string };

// stockId null means a cash offer: the shop buys the device outright.
export async function createQuote(input: {
  shopSlug: string;
  stockId: string | null;
  phone: unknown;
  customerName?: string;
}): Promise<CreateQuoteResult> {
  const store = getStore();
  const shop = await store.getShopBySlug(String(input.shopSlug));
  if (!shop) return { ok: false, error: "This shop no longer exists." };
  const item = input.stockId ? await store.getStock(String(input.stockId)) : null;
  if (input.stockId) {
    if (!item || item.shopId !== shop.id) return { ok: false, error: "That item isn't in this shop." };
    if (item.status !== "available") return { ok: false, error: "Sorry, that one has just been sold. Pick another one." };
  }

  const phone = cleanPhone(input.phone, shop.rules.customModels);
  if (!phone) return { ok: false, error: "Some of your details are missing. Check the form and try again." };
  if ("error" in phone) return { ok: false, error: phone.error };

  const result = item ? computeQuote(item.price, phone, shop.rules) : computeCashOffer(phone, shop.rules);
  if (result.status !== "ok") return { ok: false, error: result.reason };

  const from = await sender();
  const limited = spamCheck(await store.listQuotes(shop.id), from);
  if (limited) return { ok: false, error: limited };

  const customerName = String(input.customerName ?? "").trim().slice(0, 60);
  const expiresAt = new Date(Date.now() + shop.quoteValidHours * 3_600_000).toISOString();

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = quoteCode();
    try {
      await store.createQuote({
        id,
        shopId: shop.id,
        stockId: item?.id ?? null,
        topUp: result.topUp,
        customerName,
        status: "sent",
        expiresAt,
        snapshot: {
          shopName: shop.name,
          kind: item ? "swap" : "sell",
          newPhone: item
            ? {
                modelId: item.modelId,
                storageGb: item.storageGb,
                colour: item.colour,
                grade: item.grade,
                batteryHealth: item.batteryHealth,
                price: item.price,
              }
            : null,
          customerPhone: phone,
          result,
          from,
        },
      });
      return { ok: true, id, uploadToken: photoToken(id) };
    } catch (e) {
      if (e instanceof Error && e.message === "duplicate") continue;
      console.error(e);
      return { ok: false, error: "We couldn't save your quote. Please try again." };
    }
  }
  return { ok: false, error: "We couldn't save your quote. Please try again." };
}

// A customer wanted to bring in a model this shop has no price for. The shop sees
// these on its desk, so it knows which prices to add.
const askLog = new Map<string, number[]>();

export async function recordDemand(input: {
  shopSlug: string;
  modelId?: string | null;
  storageGb?: number | null;
  text?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const now = Date.now();
  const recent = (askLog.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= 10) return { ok: false, error: "Too many requests. Message the shop on WhatsApp instead." };

  const shop = await getStore().getShopBySlug(String(input.shopSlug));
  if (!shop) return { ok: false, error: "This shop no longer exists." };
  const askedId = input.modelId ? String(input.modelId) : "";
  const model = askedId && shopHasModel(shop.rules.customModels, askedId) ? getPhone(askedId) : undefined;
  const storage = model && model.storages.includes(Number(input.storageGb)) ? Number(input.storageGb) : null;
  const text = String(input.text ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!model && text.length < 2) return { ok: false, error: "Tell us the model." };
  // Already priced? Then there's nothing to ask for.
  if (model && storage && shop.rules.values[valueKey(model.id, storage)] > 0) {
    return { ok: false, error: "The shop already takes that one. Pick it from the list." };
  }
  recent.push(now);
  askLog.set(ip, recent);
  await getStore().recordDemand({ shopId: shop.id, modelId: model?.id ?? null, storageGb: storage, text: model ? model.name : text });
  return { ok: true };
}
