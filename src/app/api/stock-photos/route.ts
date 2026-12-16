import { randomBytes } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sessionShopId } from "@/lib/auth";
import { putStockPhoto, stockPhotoPath } from "@/lib/photos";

const MAX_BYTES = 3 * 1024 * 1024;

// A signed-in vendor uploads a photo of the actual gadget. The stock form keeps the
// address it gets back and saves it with the item.
export async function POST(req: NextRequest) {
  const shopId = await sessionShopId();
  if (!shopId) return NextResponse.json({ error: "Log in again" }, { status: 401 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return NextResponse.json({ error: "Photo too big" }, { status: 413 });
  // The browser converts every photo to JPEG first. JPEG files start with FF D8 FF.
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return NextResponse.json({ error: "Not a JPEG" }, { status: 415 });
  const key = randomBytes(8).toString("hex");
  try {
    await putStockPhoto(shopId, key, bytes);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not save the photo" }, { status: 500 });
  }
  return NextResponse.json({ url: stockPhotoPath(shopId, key) });
}
