import { NextResponse } from "next/server";
import { getPhoto } from "@/lib/photos";
import { getStore } from "@/lib/store";

// Anyone with the quote link can see its photos, the same as the quote.
export async function GET(_: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const idx = Number(n);
  const quote = await getStore().getQuote(id.toUpperCase());
  if (!quote || !Number.isInteger(idx) || idx < 0 || idx >= (quote.snapshot.photos ?? 0)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const bytes = await getPhoto(quote.id, idx);
  if (!bytes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(Buffer.from(bytes), {
    headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
