import { requireShop } from "@/lib/vendor";
import { shopLogo } from "@/lib/logo";
import { ShopBadge } from "@/components/ui";
import { VendorTabs } from "./tabs";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const shop = await requireShop();
  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-paper/90 px-5 py-3 backdrop-blur">
        <ShopBadge name={shop.name} city={shop.city} hours="Swap desk" logo={shopLogo(shop)} />
        <a href={`/s/${shop.slug}`} target="_blank" className="shrink-0 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold">
          View shop
        </a>
      </header>
      {children}
      <VendorTabs />
    </div>
  );
}
