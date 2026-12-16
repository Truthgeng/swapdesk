import { readFile } from "fs/promises";
import { join } from "path";
import { ImageResponse } from "next/og";
import { PhoneArt } from "@/components/phone-art";
import { batteryText, cameraText, getPhone, storageLabel } from "@/lib/phones";
import { logoDataUri, stockPhotoBytes } from "@/lib/photos";
import { initialsOf, shopLogo } from "@/lib/logo";
import { formatNaira } from "@/lib/quote";
import { qrDataUri } from "@/lib/qr";
import { siteUrl } from "@/lib/site";
import { getStore } from "@/lib/store";
import { svgToString } from "@/lib/svg-string";

// A 1080x1920 picture of one stock item for WhatsApp status and Instagram stories,
// with a QR code that opens the item's swap page.
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; stockId: string }> }) {
  const { slug, stockId } = await params;
  const store = getStore();
  const shop = await store.getShopBySlug(slug);
  const item = await store.getStock(stockId);
  const model = item ? getPhone(item.modelId) : undefined;
  if (!shop || !item || item.shopId !== shop.id || !model) return new Response("Not found", { status: 404 });

  const [inter, bricolage] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Inter-Medium.ttf")),
    readFile(join(process.cwd(), "assets/fonts/BricolageGrotesque-ExtraBold.ttf")),
  ]);
  const link = `${await siteUrl()}/s/${shop.slug}/${item.id}`;
  const qr = await qrDataUri(link, "#070908", "#d7f25c");
  const art = svgToString(PhoneArt({ modelId: item.modelId, colour: item.colour, decorative: true }));
  const artUri = `data:image/svg+xml;base64,${Buffer.from(art).toString("base64")}`;
  const vb = /viewBox="0 0 (\d+) (\d+)"/.exec(art);
  const ratio = vb ? Number(vb[1]) / Number(vb[2]) : 0.5;
  const artH = ratio > 1 ? 560 : 760;
  // The vendor's own photo of the item, when they added one.
  const photo = await stockPhotoBytes(item.photoUrl).catch(() => null);
  const photoUri = photo ? `data:image/jpeg;base64,${Buffer.from(photo).toString("base64")}` : null;
  const logoUri = await logoDataUri(shopLogo(shop));

  const facts = [
    storageLabel(item.storageGb),
    item.colour,
    item.grade !== "new" && item.batteryHealth ? `${item.batteryHealth}% battery` : null,
    cameraText(model),
    batteryText(model),
  ].filter(Boolean) as string[];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#070908",
        backgroundImage: "radial-gradient(circle at 20% 0%, rgba(11,93,59,0.85), transparent 55%), radial-gradient(circle at 90% 70%, rgba(215,242,92,0.16), transparent 45%)",
        color: "#eef1e8",
        padding: "96px 80px 88px",
        fontFamily: "Inter",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {logoUri ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUri} alt="" width={96} height={96} style={{ borderRadius: 96, border: "2px solid rgba(215,242,92,0.4)" }} />
          ) : (
            <div style={{ display: "flex", width: 96, height: 96, borderRadius: 96, alignItems: "center", justifyContent: "center", border: "2px solid rgba(215,242,92,0.4)", color: "#d7f25c", fontFamily: "Bricolage", fontSize: 38 }}>
              {initialsOf(shop.name)}
            </div>
          )}
          <span style={{ fontFamily: "Bricolage", fontSize: 48 }}>{shop.name}</span>
        </div>
        <span style={{ color: "rgba(255,255,255,0.6)" }}>{shop.city}</span>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", position: "relative" }}>
        <div style={{ position: "absolute", width: 640, height: 640, borderRadius: 640, background: "rgba(215,242,92,0.18)", filter: "blur(80px)" }} />
        {photoUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUri} alt="" width={920} height={780} style={{ objectFit: "cover", borderRadius: 48, border: "2px solid rgba(255,255,255,0.14)" }} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artUri} alt="" height={artH} width={Math.round(artH * ratio)} />
        )}
      </div>
      <div style={{ display: "flex", fontSize: 30, color: "#d7f25c", fontWeight: 500 }}>{item.grade === "new" ? "Brand new" : "In stock now"}</div>
      <div style={{ display: "flex", fontFamily: "Bricolage", fontSize: model.name.length > 18 ? 84 : 104, lineHeight: 1.02, marginTop: 8 }}>{model.name}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 28 }}>
        {facts.map((f) => (
          <span key={f} style={{ display: "flex", fontSize: 28, padding: "10px 22px", borderRadius: 999, border: "2px solid rgba(255,255,255,0.18)", color: "rgba(255,255,255,0.85)" }}>
            {f}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 52, background: "#d7f25c", color: "#0a0d0a", borderRadius: 48, padding: "36px 40px" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <span style={{ fontSize: 30 }}>Price</span>
          <span style={{ fontFamily: "Bricolage", fontSize: 96, lineHeight: 1.05 }}>{formatNaira(item.price)}</span>
          <span style={{ fontSize: 28, marginTop: 10 }}>Scan to see your swap top-up</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="" width={230} height={230} style={{ borderRadius: 20 }} />
      </div>
    </div>,
    {
      width: 1080,
      height: 1920,
      fonts: [
        { name: "Inter", data: inter, weight: 500, style: "normal" },
        { name: "Bricolage", data: bricolage, weight: 800, style: "normal" },
      ],
      headers: { "cache-control": "public, max-age=300" },
    },
  );
}
