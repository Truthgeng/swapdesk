import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPhone } from "@/lib/phones";
import { getStore } from "@/lib/store";
import { getLang } from "@/lib/lang";
import { SwapFlow } from "./swap-flow";

type Props = { params: Promise<{ slug: string; stockId: string }> };

export const metadata: Metadata = { title: "Get your swap quote" };

export default async function SwapPage({ params }: Props) {
  const { slug, stockId } = await params;
  const store = getStore();
  const shop = await store.getShopBySlug(slug);
  if (!shop) notFound();
  const item = await store.getStock(stockId);
  if (!item || item.shopId !== shop.id || !getPhone(item.modelId)) notFound();

  return (
    <SwapFlow
      shop={{ slug: shop.slug, name: shop.name, whatsapp: shop.whatsapp }}
      item={{
        id: item.id,
        modelId: item.modelId,
        storageGb: item.storageGb,
        colour: item.colour,
        grade: item.grade,
        batteryHealth: item.batteryHealth,
        price: item.price,
        sold: item.status !== "available",
      }}
      rules={shop.rules}
      lang={await getLang()}
    />
  );
}
