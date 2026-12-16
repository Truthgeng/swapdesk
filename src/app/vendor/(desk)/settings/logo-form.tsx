"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShopLogo } from "@/components/ui";
import { squarePhoto } from "@/lib/shrink";
import { removeLogo, saveLogo } from "../../actions";

// The shop's logo, shown in a circle on the shop page, items, quotes, receipts, share cards and the poster.
export function LogoForm({ name, logo, locked }: { name: string; logo: string | null; locked: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});

  async function pick(file: File | undefined) {
    if (!file) return;
    setMsg({});
    setBusy(true);
    try {
      const blob = await squarePhoto(file);
      const res = await fetch("/api/stock-photos", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error || "Upload failed");
      const r = await saveLogo(body.url);
      setMsg(r ?? {});
      router.refresh();
    } catch (e) {
      setMsg({ error: e instanceof Error && e.message !== "photo" ? `${e.message}. Try again.` : "That picture couldn't be read. Try another." });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    const r = await removeLogo();
    setMsg(r ?? {});
    setBusy(false);
    router.refresh();
  }

  return (
    <section className="mt-3 glass rounded-3xl p-4">
      <div className="text-xs font-semibold text-lime">Shop logo</div>
      <div className="mt-3 flex items-center gap-4">
        <ShopLogo name={name} logo={logo} className="size-16 text-xl" />
        {locked ? (
          <p className="text-sm text-muted">The sample shop keeps its logo. Make your own shop to add yours.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label className={`cursor-pointer rounded-full border border-line bg-card px-3.5 py-2 text-sm font-semibold ${busy ? "opacity-60" : ""}`}>
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
              {busy ? "Saving…" : logo ? "Change logo" : "Add your logo"}
            </label>
            {logo && !busy && (
              <button type="button" onClick={remove} className="rounded-full px-3 py-2 text-sm font-semibold text-muted">
                Remove
              </button>
            )}
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        {msg.error ? <span className="text-warn">{msg.error}</span> : msg.ok ? <span className="text-lime">{msg.ok}</span> : "Customers see it on your shop, your items, their quotes and receipts, and your poster. A square picture works best; the middle is used."}
      </p>
    </section>
  );
}
