import { NextResponse } from "next/server";
import { getStockPhoto, STOCK_KEY } from "@/lib/photos";

const UUID = /^[0-9a-f-]{36}$/i;

// Stock photos are shown on the public shop page, so anyone can load them.
// A photo's key never changes, so browsers and Vercel can keep it for a year.
export async function GET(_: Request, { params }: { params: Promise<{ shopId: string; key: string }> }) {
  const { shopId, key } = await params;
  if (!UUID.test(shopId) || !STOCK_KEY.test(key)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const bytes = await getStockPhoto(shopId, key);
  if (!bytes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(Buffer.from(bytes), {
    headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
}
