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
      <section className="mt-4 glass rounded-3xl p-4">
        <div className="text-xs font-semibold text-lime">Your swap link</div>
        <p className="mt-1 text-sm text-muted">Put it in your Instagram bio and on your WhatsApp status.</p>
        <div className="text-ink">
          <CopyLink link={link} />
        </div>
        <a href="/vendor/poster" className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-card px-4 py-3 text-sm font-semibold">
          <span>Print a QR poster for your counter</span>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
        </a>
      </section>
      <SettingsForm shop={{ name: shop.name, whatsapp: shop.whatsapp, address: shop.address, city: shop.city, hours: shop.hours, mapUrl: shop.mapUrl ?? "", quoteValidHours: shop.quoteValidHours }} />
      <form action={logout} className="mt-3 pb-6">
        <button className="w-full rounded-full border border-line py-3 text-sm font-semibold">Log out</button>
      </form>
    </main>
  );
}
