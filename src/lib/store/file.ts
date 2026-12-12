// Local JSON store, used when Supabase isn't configured (local dev and demos).
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { DemandAsk, NewQuote, NewShop, NewStock, Quote, QuoteSnapshot, QuoteStatus, Shop, StockItem, Store } from "../types";

type Db = { shops: Shop[]; stock: StockItem[]; quotes: Quote[]; asks?: DemandAsk[] };

export class FileStore implements Store {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private file = process.env.SWAPDESK_DATA_FILE || path.join(process.cwd(), ".data", "db.json")) {}

  private async read(): Promise<Db> {
    try {
      return JSON.parse(await fs.readFile(this.file, "utf8")) as Db;
    } catch {
      return { shops: [], stock: [], quotes: [] };
    }
  }

  // Serialise writes so two requests can't overwrite each other.
  private mutate<T>(fn: (db: Db) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const db = await this.read();
      const out = fn(db);
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(db, null, 2));
      await fs.rename(tmp, this.file);
      return out;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async getShopBySlug(slug: string) {
    return (await this.read()).shops.find((s) => s.slug === slug) ?? null;
  }
  async getShopById(id: string) {
    return (await this.read()).shops.find((s) => s.id === id) ?? null;
  }
  createShop(shop: NewShop) {
    return this.mutate((db) => {
      if (db.shops.some((s) => s.slug === shop.slug)) throw new Error("duplicate");
      const row: Shop = { ...shop, id: randomUUID(), createdAt: new Date().toISOString() };
      db.shops.push(row);
      return row;
    });
  }
  async updateShop(id: string, patch: Partial<NewShop>) {
    await this.mutate((db) => {
      const s = db.shops.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    });
  }

  async listStock(shopId: string, opts?: { includeSold?: boolean }) {
    return (await this.read()).stock
      .filter((s) => s.shopId === shopId && (opts?.includeSold || s.status === "available"))
      .sort((a, b) => b.price - a.price);
  }
  async getStock(id: string) {
    return (await this.read()).stock.find((s) => s.id === id) ?? null;
  }
  createStock(item: NewStock) {
    return this.mutate((db) => {
      const row: StockItem = { ...item, id: randomUUID(), createdAt: new Date().toISOString() };
      db.stock.push(row);
      return row;
    });
  }
  async updateStock(id: string, patch: Partial<NewStock>) {
    await this.mutate((db) => {
      const s = db.stock.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    });
  }
  async deleteStock(id: string) {
    await this.mutate((db) => {
      db.stock = db.stock.filter((x) => x.id !== id);
      for (const q of db.quotes) if (q.stockId === id) q.stockId = null;
    });
  }

  createQuote(q: NewQuote) {
    return this.mutate((db) => {
      if (db.quotes.some((x) => x.id === q.id)) throw new Error("duplicate");
      const row: Quote = { ...q, createdAt: new Date().toISOString() };
      db.quotes.push(row);
      return row;
    });
  }
  async getQuote(id: string) {
    return (await this.read()).quotes.find((q) => q.id === id) ?? null;
  }
  async listQuotes(shopId: string) {
    return (await this.read()).quotes
      .filter((q) => q.shopId === shopId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async updateQuoteStatus(id: string, status: QuoteStatus) {
    await this.mutate((db) => {
      const q = db.quotes.find((x) => x.id === id);
      if (q) q.status = status;
    });
  }
  async updateQuoteSnapshot(id: string, snapshot: QuoteSnapshot) {
    await this.mutate((db) => {
      const q = db.quotes.find((x) => x.id === id);
      if (q) q.snapshot = snapshot;
    });
  }

  async recordDemand(ask: Omit<DemandAsk, "id" | "createdAt">) {
    await this.mutate((db) => {
      (db.asks ??= []).push({ ...ask, id: randomUUID(), createdAt: new Date().toISOString() });
    });
  }
  async listDemand(shopId: string) {
    return ((await this.read()).asks ?? [])
      .filter((a) => a.shopId === shopId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}
