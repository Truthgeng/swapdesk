import { readFile } from "fs/promises";
import { join } from "path";
import { ImageResponse } from "next/og";
import { phoneTitle } from "@/lib/compare";
import { formatNaira } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { shopLogo } from "@/lib/logo";
import { logoDataUri } from "@/lib/photos";

export const alt = "Swap quote";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The card WhatsApp shows when the quote link is shared.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inter, bricolage] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Inter-Medium.ttf")),
    readFile(join(process.cwd(), "assets/fonts/BricolageGrotesque-ExtraBold.ttf")),
  ]);
  const opts = {
    ...size,
    fonts: [
      { name: "Inter", data: inter, weight: 500 as const, style: "normal" as const },
      { name: "Bricolage", data: bricolage, weight: 800 as const, style: "normal" as const },
    ],
  };
  const store = getStore();
  const quote = await store.getQuote(id.toUpperCase());
  const shop = quote ? await store.getShopById(quote.shopId) : null;

  if (!quote || !shop) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#070908", color: "#eef1e8", fontSize: 64 }}>
        Quote not found
      </div>,
      opts,
    );
  }
  const s = quote.snapshot;
  const yours = phoneTitle(s.customerPhone.modelId, s.customerPhone.storageGb);
  const theirs = s.newPhone ? phoneTitle(s.newPhone.modelId, s.newPhone.storageGb) : null;
  const logoUri = await logoDataUri(shopLogo(shop));

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#070908", backgroundImage: "radial-gradient(circle at 12% 0%, rgba(11,93,59,0.7), transparent 55%), radial-gradient(circle at 100% 100%, rgba(215,242,92,0.12), transparent 45%)", color: "#eef1e8", padding: 64, fontFamily: "Inter" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, color: "rgba(255,255,255,0.65)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {logoUri && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUri} alt="" width={64} height={64} style={{ borderRadius: 64, border: "2px solid rgba(215,242,92,0.4)" }} />
          )}
          <span>{shop.name}</span>
        </div>
        <span>{theirs ? "Swap quote" : "Cash offer"} #{quote.id}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 56, fontSize: 56, fontFamily: "Bricolage" }}>
        <span>{yours}</span>
        {theirs && <span style={{ color: "#d7f25c" }}>→</span>}
        {theirs && <span>{theirs}</span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", background: "#d7f25c", color: "#0a0d0a", borderRadius: 36, padding: "32px 44px" }}>
        <span style={{ fontSize: 32 }}>{quote.topUp >= 0 ? "You pay the shop" : "The shop pays you"}</span>
        <span style={{ fontSize: 128, fontFamily: "Bricolage", lineHeight: 1.05 }}>{formatNaira(Math.abs(quote.topUp))}</span>
      </div>
    </div>,
    opts,
  );
}
