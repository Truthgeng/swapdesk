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

export type QuoteSnapshot = {
  shopName: string;
  newPhone: Pick<StockItem, "modelId" | "storageGb" | "colour" | "grade" | "batteryHealth" | "price">;
  customerPhone: CustomerPhone;
  result: Extract<QuoteResult, { status: "ok" }>;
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
}

export function isExpired(q: Quote, now = Date.now()): boolean {
  return q.status === "sent" && new Date(q.expiresAt).getTime() < now;
}
