import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

// Customer photos of their device. On Supabase they go in a private storage bucket
// and are only served through /api/quotes/[id]/photos/[n], like the quote itself.
const BUCKET = "swap-photos";

function supabase() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

const localDir = () => path.join(path.dirname(process.env.SWAPDESK_DATA_FILE || path.join(process.cwd(), ".data", "db.json")), "photos");
const name = (quoteId: string, n: number) => `${quoteId}/${n}.jpg`;

export async function putPhoto(quoteId: string, n: number, bytes: Uint8Array): Promise<void> {
  const db = supabase();
  if (!db) {
    const file = path.join(localDir(), name(quoteId, n));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes);
    return;
  }
  const up = () => db.storage.from(BUCKET).upload(name(quoteId, n), bytes, { contentType: "image/jpeg", upsert: true });
  let res = await up();
  if (res.error && /bucket not found/i.test(res.error.message)) {
    // First photo ever: make the private bucket, then try again.
    await db.storage.createBucket(BUCKET, { public: false, fileSizeLimit: "3MB", allowedMimeTypes: ["image/jpeg"] });
    res = await up();
  }
  if (res.error) throw new Error(res.error.message);
}

export async function getPhoto(quoteId: string, n: number): Promise<Uint8Array | null> {
  const db = supabase();
  if (!db) {
    try {
      return new Uint8Array(await fs.readFile(path.join(localDir(), name(quoteId, n))));
    } catch {
      return null;
    }
  }
  const res = await db.storage.from(BUCKET).download(name(quoteId, n));
  if (res.error || !res.data) return null;
  return new Uint8Array(await res.data.arrayBuffer());
}

// Vendor photos of the actual gadget in stock. Same private bucket, under stock/<shopId>/.
// Each upload gets a new random key, so a photo's address never changes and can be cached.
export const STOCK_KEY = /^[a-f0-9]{16}$/;
const stockName = (shopId: string, key: string) => `stock/${shopId}/${key}.jpg`;
export const stockPhotoPath = (shopId: string, key: string) => `/api/stock-photos/${shopId}/${key}`;

export function parseStockPhotoPath(url: string, shopId: string): string | null {
  const prefix = `/api/stock-photos/${shopId}/`;
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length);
  return STOCK_KEY.test(key) ? url : null;
}

export async function putStockPhoto(shopId: string, key: string, bytes: Uint8Array): Promise<void> {
  const db = supabase();
  if (!db) {
    const file = path.join(localDir(), stockName(shopId, key));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, bytes);
    return;
  }
  const up = () => db.storage.from(BUCKET).upload(stockName(shopId, key), bytes, { contentType: "image/jpeg", upsert: false });
  let res = await up();
  if (res.error && /bucket not found/i.test(res.error.message)) {
    await db.storage.createBucket(BUCKET, { public: false, fileSizeLimit: "3MB", allowedMimeTypes: ["image/jpeg"] });
    res = await up();
  }
  if (res.error) throw new Error(res.error.message);
}

export async function getStockPhoto(shopId: string, key: string): Promise<Uint8Array | null> {
  const db = supabase();
  if (!db) {
    try {
      return new Uint8Array(await fs.readFile(path.join(localDir(), stockName(shopId, key))));
    } catch {
      return null;
    }
  }
  const res = await db.storage.from(BUCKET).download(stockName(shopId, key));
  if (res.error || !res.data) return null;
  return new Uint8Array(await res.data.arrayBuffer());
}

// Reads the photo behind a stored stock photo address, for the share card.
export async function stockPhotoBytes(url: string | null): Promise<Uint8Array | null> {
  const m = url ? /^\/api\/stock-photos\/([^/]+)\/([a-f0-9]{16})$/.exec(url) : null;
  return m ? getStockPhoto(m[1], m[2]) : null;
}

// The shop's logo as a data address, for the share card and quote preview pictures.
// A built-in logo is read from public/shops (next.config.ts ships those files with these routes).
export async function logoDataUri(logo: string | null): Promise<string | null> {
  if (!logo) return null;
  try {
    const bytes = logo.startsWith("/shops/") ? new Uint8Array(await fs.readFile(path.join(process.cwd(), "public", logo))) : await stockPhotoBytes(logo);
    return bytes ? `data:image/jpeg;base64,${Buffer.from(bytes).toString("base64")}` : null;
  } catch {
    return null;
  }
}
