"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

function saveLang(l: Lang) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

// English or Pidgin for the customer pages. Kept in a cookie for a year.
export function LangToggle({ lang }: { lang: Lang }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (l: Lang) => {
    if (l === lang) return;
    saveLang(l);
    start(() => router.refresh());
  };
  return (
    <div role="group" aria-label="Language" className={`flex shrink-0 rounded-full border border-line bg-card p-0.5 text-xs font-semibold ${pending ? "opacity-60" : ""}`}>
      {(["en", "pcm"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-2.5 py-1 ${lang === l ? "bg-lime text-night" : "text-muted"}`}
        >
          {l === "en" ? "EN" : "Pidgin"}
        </button>
      ))}
    </div>
  );
}
