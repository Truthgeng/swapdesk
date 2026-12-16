import Link from "next/link";
import { notFound } from "next/navigation";
import { requireShop } from "@/lib/vendor";
import { ModelForm } from "../model-form";

export default async function NewModelPage({ searchParams }: { searchParams: Promise<{ id?: string; name?: string; from?: string }> }) {
  const shop = await requireShop();
  const { id, name, from } = await searchParams;
  const editing = id ? (shop.rules.customModels ?? []).find((m) => m.id === id && !m.hidden) : undefined;
  if (id && !editing) notFound();
  const back = from === "stock" ? { href: "/vendor/stock/new", label: "Add a gadget" } : { href: "/vendor/models", label: "Your own models" };
  return (
    <main className="px-5 pt-6">
      <Link href={back.href} className="text-sm font-semibold text-muted">
        ← {back.label}
      </Link>
      <h1 className="mb-1 mt-2 font-display text-2xl font-extrabold tracking-tight">{editing ? `Edit ${editing.name}` : "Add your own model"}</h1>
      <p className="mb-5 text-sm text-muted">Brand, name, type and storage are enough. The specs show on the side-by-side comparison, so add the ones you know.</p>
      <ModelForm model={editing} startName={name?.slice(0, 60)} next={from === "stock" ? "stock" : "rules"} />
    </main>
  );
}
