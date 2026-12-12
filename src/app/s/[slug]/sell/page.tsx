import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStore } from "@/lib/store";
import { getLang } from "@/lib/lang";
import { ensureDemoShop, DEMO_SLUG } from "@/lib/demo";
import { cashSettings } from "@/lib/quote";
import { SwapFlow } from "../[stockId]/swap/swap-flow";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Get a cash offer" };

// The customer only wants to sell. Same questions as a swap, and the shop pays them.
export default async function SellPage({ params }: Props) {
  const { slug } = await params;
  if (slug === DEMO_SLUG) await ensureDemoShop();
  const shop = await getStore().getShopBySlug(slug);
  if (!shop || !cashSettings(shop.rules).on) notFound();
  return <SwapFlow shop={{ slug: shop.slug, name: shop.name, whatsapp: shop.whatsapp }} item={null} rules={shop.rules} lang={await getLang()} />;
}
