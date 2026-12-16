import { getStore, storeKind } from "@/lib/store";
import { DEMO_SLUG } from "@/lib/demo";

// Vercel calls this once a day (see vercel.json). The small read keeps the free
// Supabase project from pausing for lack of use, so the demo shop stays up.
export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    const shop = await getStore().getShopBySlug(DEMO_SLUG);
    return Response.json({ ok: true, db: storeKind(), demoShop: Boolean(shop), ms: Date.now() - started });
  } catch (e) {
    console.error("health check failed", e);
    return Response.json({ ok: false, db: storeKind() }, { status: 503 });
  }
}
