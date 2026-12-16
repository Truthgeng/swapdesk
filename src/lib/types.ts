import type { CustomerPhone, QuoteResult, SwapRules } from "./quote";

export type Grade = "new" | "uk_used" | "ng_used";
export const GRADE_LABELS: Record<Grade, string> = {
  new: "Brand new",
  uk_used: "UK used",
  ng_used: "Naija used",
};

export type Shop = {
  id: string;
  slug: string;
  name: string;
  whatsapp: string;
  address: string;
  city: string;
  hours: string;
  mapUrl: string | null;
  quoteValidHours: number;
  pinHash: string;
  rules: SwapRules;
  createdAt: string;
};

export type PublicShop = Omit<Shop, "pinHash">;

export type StockItem = {
  id: string;
  shopId: string;
  modelId: string;
  storageGb: number;
  colour: string;
  grade: Grade;
  batteryHealth: number | null;
  price: number;
  photoUrl: string | null;
  note: string;
  status: "available" | "sold";
  createdAt: string;
};

export type QuoteStatus = "sent" | "came_in" | "done" | "cancelled";

export type NewPhoneSnapshot = Pick<StockItem, "modelId" | "storageGb" | "colour" | "grade" | "batteryHealth" | "price">;

// "swap": trade in for a stock item. "sell": the shop buys the device for cash.
export type QuoteKind = "swap" | "sell";

export type QuoteSnapshot = {
  shopName: string;
  kind?: QuoteKind; // missing on quotes made before cash offers, which are all swaps
  newPhone: NewPhoneSnapshot | null; // null for a cash offer
  customerPhone: CustomerPhone;
  result: Extract<QuoteResult, { status: "ok" }>;
  photos?: number; // how many photos the customer added
  receipt?: { newImei: string | null; doneAt: string };
  from?: { d: string; n: string }; // one-way tags of the sender's device and network, for the spam guard
};

export const quoteKind = (q: Pick<Quote, "snapshot">): QuoteKind => q.snapshot.kind ?? "swap";

// A model a customer wanted to bring in that the shop has no price for.
export type DemandAsk = {
  id: string;
  shopId: string;
  modelId: string | null; // null when they typed a model we don't list
  storageGb: number | null;
  text: string; // what they typed, or the model name
  createdAt: string;
};

export type Quote = {
  id: string;
  shopId: string;
  stockId: string | null;
  topUp: number;
  customerName: string;
  status: QuoteStatus;
  snapshot: QuoteSnapshot;
  createdAt: string;
  expiresAt: string;
};

export type NewShop = Omit<Shop, "id" | "createdAt">;
export type NewStock = Omit<StockItem, "id" | "createdAt">;
export type NewQuote = Omit<Quote, "createdAt">;

export interface Store {
  getShopBySlug(slug: string): Promise<Shop | null>;
  getShopById(id: string): Promise<Shop | null>;
  createShop(shop: NewShop): Promise<Shop>;
  updateShop(id: string, patch: Partial<NewShop>): Promise<void>;

  listStock(shopId: string, opts?: { includeSold?: boolean }): Promise<StockItem[]>;
  getStock(id: string): Promise<StockItem | null>;
  createStock(item: NewStock): Promise<StockItem>;
  updateStock(id: string, patch: Partial<NewStock>): Promise<void>;
  deleteStock(id: string): Promise<void>;

  createQuote(q: NewQuote): Promise<Quote>; // throws "duplicate" if the id is taken
  getQuote(id: string): Promise<Quote | null>;
  listQuotes(shopId: string): Promise<Quote[]>;
  updateQuoteStatus(id: string, status: QuoteStatus): Promise<void>;
  updateQuoteSnapshot(id: string, snapshot: QuoteSnapshot): Promise<void>;

  recordDemand(ask: Omit<DemandAsk, "id" | "createdAt">): Promise<void>;
  listDemand(shopId: string): Promise<DemandAsk[]>;
}

export function isExpired(q: Quote, now = Date.now()): boolean {
  return q.status === "sent" && new Date(q.expiresAt).getTime() < now;
}
