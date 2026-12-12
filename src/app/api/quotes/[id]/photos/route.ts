import { NextResponse, type NextRequest } from "next/server";
import { checkPhotoToken } from "@/lib/auth";
import { putPhoto } from "@/lib/photos";
import { getStore } from "@/lib/store";

const MAX_BYTES = 3 * 1024 * 1024;
const WINDOW_MS = 30 * 60_000;

// The browser that made the quote adds up to 3 photos, within 30 minutes.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.toUpperCase();
  const token = req.headers.get("x-upload-token") ?? "";
  if (!checkPhotoToken(id, token)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const store = getStore();
  const quote = await store.getQuote(id);
  if (!quote) return NextResponse.json({ error: "No such quote" }, { status: 404 });
  if (Date.now() - new Date(quote.createdAt).getTime() > WINDOW_MS) return NextResponse.json({ error: "Too late to add photos" }, { status: 403 });
  const n = quote.snapshot.photos ?? 0;
  if (n >= 3) return NextResponse.json({ error: "3 photos at most" }, { status: 400 });

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return NextResponse.json({ error: "Photo too big" }, { status: 413 });
  // JPEG files start with FF D8 FF. The browser converts every photo to JPEG first.
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return NextResponse.json({ error: "Not a JPEG" }, { status: 415 });

  try {
    await putPhoto(id, n, bytes);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not save the photo" }, { status: 500 });
  }
  await store.updateQuoteSnapshot(id, { ...quote.snapshot, photos: n + 1 });
  return NextResponse.json({ ok: true, n });
}
