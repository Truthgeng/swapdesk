// Supabase store. Server only: it uses the service role key.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import type { DemandAsk, NewQuote, NewShop, NewStock, Quote, QuoteSnapshot, QuoteStatus, Shop, StockItem, Store } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const shopFromRow = (r: any): Shop => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  whatsapp: r.whatsapp,
  address: r.address,
  city: r.city,
  hours: r.hours,
  mapUrl: r.map_url,
  quoteValidHours: r.quote_valid_hours,
  pinHash: r.pin_hash,
  rules: r.rules,
  createdAt: r.created_at,
});
const shopToRow = (s: Partial<NewShop>) =>
  strip({
    slug: s.slug,
    name: s.name,
    whatsapp: s.whatsapp,
    address: s.address,
    city: s.city,
    hours: s.hours,
    map_url: s.mapUrl,
    quote_valid_hours: s.quoteValidHours,
    pin_hash: s.pinHash,
    rules: s.rules,
  });

const stockFromRow = (r: any): StockItem => ({
  id: r.id,
  shopId: r.shop_id,
  modelId: r.model_id,
  storageGb: r.storage_gb,
  colour: r.colour,
  grade: r.grade,
  batteryHealth: r.battery_health,
  price: r.price,
  photoUrl: r.photo_url,
  note: r.note,
  status: r.status,
  createdAt: r.created_at,
});
const stockToRow = (s: Partial<NewStock>) =>
  strip({
    shop_id: s.shopId,
    model_id: s.modelId,
    storage_gb: s.storageGb,
    colour: s.colour,
    grade: s.grade,
    battery_health: s.batteryHealth,
    price: s.price,
    photo_url: s.photoUrl,
    note: s.note,
    status: s.status,
  });

const quoteFromRow = (r: any): Quote => ({
  id: r.id,
  shopId: r.shop_id,
  stockId: r.stock_id,
  topUp: r.top_up,
  customerName: r.customer_name,
  status: r.status,
  snapshot: r.snapshot,
  createdAt: r.created_at,
  expiresAt: r.expires_at,
});

function strip<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "23505") throw new Error("duplicate");
    throw new Error(res.error.message);
  }
  return res.data;
}

export class SupabaseStore implements Store {
  private db: SupabaseClient;
  constructor(url: string, serviceKey: string) {
    this.db = createClient(url, serviceKey, { auth: { persistSession: false } });
  }

  async getShopBySlug(slug: string) {
    const r = check(await this.db.from("shops").select("*").eq("slug", slug).maybeSingle());
    return r ? shopFromRow(r) : null;
  }
  async getShopById(id: string) {
    const r = check(await this.db.from("shops").select("*").eq("id", id).maybeSingle());
    return r ? shopFromRow(r) : null;
  }
  async createShop(shop: NewShop) {
    return shopFromRow(check(await this.db.from("shops").insert(shopToRow(shop)).select("*").single()));
  }
  async updateShop(id: string, patch: Partial<NewShop>) {
    check(await this.db.from("shops").update(shopToRow(patch)).eq("id", id));
  }

  async listStock(shopId: string, opts?: { includeSold?: boolean }) {
    let q = this.db.from("stock").select("*").eq("shop_id", shopId);
    if (!opts?.includeSold) q = q.eq("status", "available");
    return (check(await q.order("price", { ascending: false })) ?? []).map(stockFromRow);
  }
  async getStock(id: string) {
    const r = check(await this.db.from("stock").select("*").eq("id", id).maybeSingle());
    return r ? stockFromRow(r) : null;
  }
  async createStock(item: NewStock) {
    return stockFromRow(check(await this.db.from("stock").insert(stockToRow(item)).select("*").single()));
  }
  async updateStock(id: string, patch: Partial<NewStock>) {
    check(await this.db.from("stock").update(stockToRow(patch)).eq("id", id));
  }
  async deleteStock(id: string) {
    check(await this.db.from("stock").delete().eq("id", id));
  }

  async createQuote(q: NewQuote) {
    const row = {
      id: q.id,
      shop_id: q.shopId,
      stock_id: q.stockId,
      top_up: q.topUp,
      customer_name: q.customerName,
      status: q.status,
      snapshot: q.snapshot,
      expires_at: q.expiresAt,
    };
    return quoteFromRow(check(await this.db.from("quotes").insert(row).select("*").single()));
  }
  async getQuote(id: string) {
    const r = check(await this.db.from("quotes").select("*").eq("id", id).maybeSingle());
    return r && r.snapshot?.kind !== "ask" ? quoteFromRow(r) : null;
  }
  async listQuotes(shopId: string) {
    const rows = check(
      await this.db
        .from("quotes")
        .select("*")
        .eq("shop_id", shopId)
        .or("snapshot->>kind.is.null,snapshot->>kind.neq.ask")
        .order("created_at", { ascending: false })
        .limit(200),
    );
    return (rows ?? []).map(quoteFromRow);
  }
  async updateQuoteStatus(id: string, status: QuoteStatus) {
    check(await this.db.from("quotes").update({ status }).eq("id", id));
  }
  async updateQuoteSnapshot(id: string, snapshot: QuoteSnapshot) {
    check(await this.db.from("quotes").update({ snapshot }).eq("id", id));
  }

  // Asks live in the quotes table as closed rows, so no new table is needed.
  async recordDemand(ask: Omit<DemandAsk, "id" | "createdAt">) {
    const now = new Date().toISOString();
    check(
      await this.db.from("quotes").insert({
        id: `ask-${randomUUID()}`,
        shop_id: ask.shopId,
        top_up: 0,
        status: "cancelled",
        snapshot: { kind: "ask", modelId: ask.modelId, storageGb: ask.storageGb, text: ask.text },
        expires_at: now,
      }),
    );
  }
  async listDemand(shopId: string) {
    const rows = check(
      await this.db
        .from("quotes")
        .select("id, shop_id, snapshot, created_at")
        .eq("shop_id", shopId)
        .eq("snapshot->>kind", "ask")
        .order("created_at", { ascending: false })
        .limit(500),
    );
    return (rows ?? []).map(
      (r: any): DemandAsk => ({
        id: r.id,
        shopId: r.shop_id,
        modelId: r.snapshot?.modelId ?? null,
        storageGb: r.snapshot?.storageGb ?? null,
        text: String(r.snapshot?.text ?? ""),
        createdAt: r.created_at,
      }),
    );
  }
}
