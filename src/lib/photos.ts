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
