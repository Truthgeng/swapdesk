"use server";

import { computeQuote, type BodyCondition, type CustomerPhone, type ScreenCondition } from "@/lib/quote";
import { getPhone } from "@/lib/phones";
import { getStore } from "@/lib/store";
import { quoteCode } from "@/lib/ids";

const SCREENS: ScreenCondition[] = ["perfect", "scratches", "cracked", "replaced"];
const BODIES: BodyCondition[] = ["clean", "dents", "cracked_back"];

function cleanPhone(input: unknown): CustomerPhone | null {
  if (!input || typeof input !== "object") return null;
  const p = input as Record<string, unknown>;
  const model = typeof p.modelId === "string" ? getPhone(p.modelId) : undefined;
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
  };
}

export type CreateQuoteResult = { ok: true; id: string } | { ok: false; error: string };

export async function createQuote(input: {
  shopSlug: string;
  stockId: string;
  phone: unknown;
  customerName?: string;
}): Promise<CreateQuoteResult> {
  const store = getStore();
  const shop = await store.getShopBySlug(String(input.shopSlug));
  if (!shop) return { ok: false, error: "This shop no longer exists." };
  const item = await store.getStock(String(input.stockId));
  if (!item || item.shopId !== shop.id) return { ok: false, error: "That phone isn't in this shop." };
  if (item.status !== "available") return { ok: false, error: "Sorry, that phone has just been sold. Pick another one." };

  const phone = cleanPhone(input.phone);
  if (!phone) return { ok: false, error: "Some of your phone's details are missing. Check the form and try again." };

  const result = computeQuote(item.price, phone, shop.rules);
  if (result.status !== "ok") return { ok: false, error: result.reason };

  const customerName = String(input.customerName ?? "").trim().slice(0, 60);
  const expiresAt = new Date(Date.now() + shop.quoteValidHours * 3_600_000).toISOString();

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = quoteCode();
    try {
      await store.createQuote({
        id,
        shopId: shop.id,
        stockId: item.id,
        topUp: result.topUp,
        customerName,
        status: "sent",
        expiresAt,
        snapshot: {
          shopName: shop.name,
          newPhone: {
            modelId: item.modelId,
            storageGb: item.storageGb,
            colour: item.colour,
            grade: item.grade,
            batteryHealth: item.batteryHealth,
            price: item.price,
          },
          customerPhone: phone,
          result,
        },
      });
      return { ok: true, id };
    } catch (e) {
      if (e instanceof Error && e.message === "duplicate") continue;
      console.error(e);
      return { ok: false, error: "We couldn't save your quote. Please try again." };
    }
  }
  return { ok: false, error: "We couldn't save your quote. Please try again." };
}
