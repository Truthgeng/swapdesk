import { siteUrl } from "@/lib/site";
import { requireShop } from "@/lib/vendor";
import { logout } from "../../actions";
import { SettingsForm } from "./settings-form";
import { CopyLink } from "@/app/q/[id]/copy-link";

export default async function SettingsPage() {
  const shop = await requireShop();
  const link = `${await siteUrl()}/s/${shop.slug}`;
  return (
    <main className="px-5 pt-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Your shop</h1>
      <section className="mt-4 rounded-3xl bg-ink p-4 text-white">
        <div className="text-xs font-semibold uppercase tracking-wider text-lime">Your swap link</div>
        <p className="mt-1 text-sm text-white/80">Put it in your Instagram bio and on your WhatsApp status.</p>
        <div className="text-ink">
          <CopyLink link={link} />
        </div>
      </section>
      <SettingsForm shop={{ name: shop.name, whatsapp: shop.whatsapp, address: shop.address, city: shop.city, hours: shop.hours, mapUrl: shop.mapUrl ?? "", quoteValidHours: shop.quoteValidHours }} />
      <form action={logout} className="mt-3 pb-6">
        <button className="w-full rounded-full border border-line py-3 text-sm font-semibold">Log out</button>
      </form>
    </main>
  );
}
