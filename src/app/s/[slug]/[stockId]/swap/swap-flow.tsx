"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PhoneArt } from "@/components/phone-art";
import { waLink, WhatsAppIcon } from "@/components/ui";
import { createQuote } from "@/app/actions";
import { compareRows, phoneTitle } from "@/lib/compare";
import { PHONES, biometricName, deviceWord, getPhone, groupOf, kindOf, storageLabel } from "@/lib/phones";
import {
  computeQuote,
  formatNaira,
  type BodyCondition,
  type CustomerPhone,
  type ScreenCondition,
  type SwapRules,
} from "@/lib/quote";
import type { Grade } from "@/lib/types";

type Item = {
  id: string;
  modelId: string;
  storageGb: number;
  colour: string;
  grade: Grade;
  batteryHealth: number | null;
  price: number;
  sold: boolean;
};

type YesNo = boolean | null;

function Choice<T extends string | boolean>({
  value,
  onChange,
  options,
  cols = 2,
}: {
  value: T | null;
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string }[];
  cols?: 2 | 3 | 4;
}) {
  const grid = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[cols];
  return (
    <div className={`grid gap-2 ${grid}`}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={String(o.value)}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={on}
            className={`rounded-2xl border px-3 py-3 text-left text-sm transition active:scale-[0.98] ${
              on ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card text-ink"
            }`}
          >
            <span className="block font-medium">{o.label}</span>
            {o.hint && <span className={`mt-0.5 block text-xs ${on ? "text-lime/70" : "text-muted"}`}>{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Field({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rise border-t border-line px-5 py-5">
      <div className="mb-3 flex items-start gap-3">
        <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-lime text-xs font-bold text-night">{n}</span>
        <div>
          <h2 className="font-semibold leading-tight">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function SwapFlow({
  shop,
  item,
  rules,
}: {
  shop: { slug: string; name: string; whatsapp: string };
  item: Item;
  rules: SwapRules;
}) {
  const router = useRouter();
  const target = getPhone(item.modelId)!;

  // Only models and storage sizes this shop takes in swaps.
  const buyable = useMemo(() => {
    const out = new Map<string, number[]>();
    for (const key of Object.keys(rules.values)) {
      if (!(rules.values[key] > 0)) continue;
      const [id, gb] = key.split(":");
      if (!getPhone(id)) continue;
      out.set(id, [...(out.get(id) ?? []), Number(gb)].sort((a, b) => a - b));
    }
    return out;
  }, [rules.values]);
  // Start on the group that matches what they want, e.g. iPad for an iPad, and show that chip first.
  const allGroups = useMemo(() => Array.from(new Set(PHONES.filter((p) => buyable.has(p.id)).map(groupOf))), [buyable]);
  const sameKind = PHONES.find((p) => buyable.has(p.id) && kindOf(p) === kindOf(target));
  const startGroup = allGroups.includes(groupOf(target)) ? groupOf(target) : sameKind ? groupOf(sameKind) : allGroups[0];
  const brands = startGroup ? [startGroup, ...allGroups.filter((g) => g !== startGroup)] : allGroups;

  const [brand, setBrand] = useState<string | null>(startGroup ?? null);
  const [modelId, setModelId] = useState<string | null>(null);
  const [storageGb, setStorageGb] = useState<number | null>(null);
  const [battery, setBattery] = useState("");
  const [batteryUnknown, setBatteryUnknown] = useState(false);
  const [biometricWorks, setBiometricWorks] = useState<YesNo>(null);
  const [screen, setScreen] = useState<ScreenCondition | null>(null);
  const [body, setBody] = useState<BodyCondition | null>(null);
  const [accountRemoved, setAccountRemoved] = useState<YesNo>(null);
  const [repaired, setRepaired] = useState<YesNo>(null);
  const [hasBox, setHasBox] = useState<YesNo>(null);
  const [step, setStep] = useState<"form" | "compare">("form");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const model = modelId ? getPhone(modelId) : undefined;
  const word = model ? deviceWord(model) : "device";
  const kind = model ? kindOf(model) : "phone";
  const batteryNum = battery === "" ? NaN : Number(battery);
  const batteryOk = batteryUnknown || (Number.isFinite(batteryNum) && batteryNum >= 1 && batteryNum <= 100);

  const answers = [modelId && storageGb, batteryOk, biometricWorks !== null, screen, body, accountRemoved !== null, repaired !== null, hasBox !== null];
  const done = answers.filter(Boolean).length;
  const complete = done === answers.length;

  const phone: CustomerPhone | null = complete
    ? {
        modelId: modelId!,
        storageGb: storageGb!,
        batteryHealth: batteryUnknown ? null : Math.round(batteryNum),
        biometricWorks: biometricWorks!,
        screen: screen!,
        body: body!,
        accountRemoved: accountRemoved!,
        repaired: repaired!,
        hasBox: hasBox!,
      }
    : null;
  const quote = phone ? computeQuote(item.price, phone, rules) : null;

  const pickModel = (id: string) => {
    setModelId(id);
    const sizes = buyable.get(id) ?? [];
    setStorageGb(sizes.length === 1 ? sizes[0] : null);
  };

  const submit = () => {
    if (!phone) return;
    setError(null);
    startTransition(async () => {
      const res = await createQuote({ shopSlug: shop.slug, stockId: item.id, phone, customerName: name });
      if (res.ok) router.push(`/q/${res.id}`);
      else setError(res.error);
    });
  };

  const header = (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-3 px-5 py-3">
        {step === "form" ? (
          <Link href={`/s/${shop.slug}/${item.id}`} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card" aria-label="Back">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
        ) : (
          <button type="button" onClick={() => setStep("form")} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card" aria-label="Back to your details">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs text-muted">Swapping for</div>
          <div className="truncate text-sm font-semibold">
            {phoneTitle(item.modelId, item.storageGb)} · {formatNaira(item.price)}
          </div>
        </div>
        <PhoneArt modelId={item.modelId} colour={item.colour} className="h-11 shrink-0" />
      </div>
      {step === "form" && (
        <div className="h-1 bg-line">
          <div className="h-1 bg-brand transition-all" style={{ width: `${(done / answers.length) * 100}%` }} />
        </div>
      )}
    </header>
  );

  if (item.sold) {
    return (
      <main className="mx-auto max-w-md">
        {header}
        <div className="p-8 text-center">
          <p className="font-semibold">This {deviceWord(target)} has just been sold.</p>
          <Link href={`/s/${shop.slug}`} className="mt-4 inline-block rounded-2xl bg-lime px-5 py-3 text-sm font-semibold text-night">
            See what else is in stock
          </Link>
        </div>
      </main>
    );
  }

  if (step === "compare" && phone && quote?.status === "ok") {
    const rows = compareRows(
      { modelId: phone.modelId, storageGb: phone.storageGb, batteryHealth: phone.batteryHealth },
      { modelId: item.modelId, storageGb: item.storageGb, batteryHealth: item.grade === "new" ? 100 : item.batteryHealth },
    );
    const gains = rows.filter((r) => r.gain).length;
    return (
      <main className="mx-auto max-w-md pb-40">
        {header}
        <section className="px-5 pt-5">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Side by side</h1>
          <p className="text-sm text-muted">{gains > 0 ? `You gain on ${gains} of ${rows.length} specs.` : "Here's how the two compare."}</p>
        </section>

        <section className="mt-4 grid grid-cols-2 gap-3 px-5">
          {[
            { label: `Your ${deviceWord(getPhone(phone.modelId))}`, id: phone.modelId, gb: phone.storageGb, colour: "", tone: "glass" },
            { label: "You get", id: item.modelId, gb: item.storageGb, colour: item.colour, tone: "border border-lime/40 bg-lime/10" },
          ].map((s) => (
            <div key={s.label} className={`rounded-3xl p-3 ${s.tone}`}>
              <div className="text-[11px] font-semibold text-muted">{s.label}</div>
              <div className="grid h-32 place-items-center">
                <PhoneArt modelId={s.id} colour={s.colour || "grey"} className="h-28 drop-shadow-md" />
              </div>
              <div className="text-sm font-semibold leading-tight">{phoneTitle(s.id, s.gb)}</div>
            </div>
          ))}
        </section>

        <section className="mt-3 px-5">
          <div className="overflow-hidden rounded-3xl glass">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[1fr_1fr] gap-3 border-b border-line px-4 py-2.5 last:border-0">
                <div>
                  <div className="text-[11px] text-muted">{r.label}</div>
                  <div className="text-sm">{r.yours}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted">&nbsp;</div>
                  <div className={`text-sm font-medium ${r.gain ? "text-brand" : ""}`}>
                    {r.gain && <span className="mr-1 inline-block size-1.5 -translate-y-0.5 rounded-full bg-brand" />}
                    {r.theirs}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5 px-5">
          <h2 className="mb-2 font-display text-base font-bold">How we got your top-up</h2>
          <div className="space-y-2 rounded-3xl glass p-4 text-sm">
            <Line label={`${phoneTitle(phone.modelId, phone.storageGb)}, clean`} value={formatNaira(quote.cleanValue)} />
            {quote.lines.map((l) => (
              <Line key={l.key} label={l.label} value={`${l.amount >= 0 ? "−" : "+"} ${formatNaira(Math.abs(l.amount))}`} tone="warn" />
            ))}
            <div className="border-t border-dashed border-line pt-2">
              <Line label={`Your ${deviceWord(getPhone(phone.modelId))}'s value`} value={formatNaira(quote.tradeInValue)} bold />
            </div>
            <Line label={`${target.name} price`} value={formatNaira(item.price)} />
          </div>
        </section>

        <section className="mt-5 px-5">
          <label className="block text-sm font-semibold" htmlFor="name">
            Your name <span className="font-normal text-muted">(optional, so the shop knows you)</span>
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Chidera"
            className="mt-2 h-12 w-full rounded-2xl border border-line bg-card px-4 text-base outline-none focus:border-ink"
          />
          <p className="mt-3 text-xs text-muted">{quote.notes.join(" ")}</p>
          {error && <p className="mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">{error}</p>}
        </section>

        <BottomBar>
          <TopUp value={quote.topUp} />
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="h-14 flex-1 rounded-2xl bg-lime font-semibold text-night transition active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? "Saving your quote…" : "Get my quote link"}
          </button>
        </BottomBar>
      </main>
    );
  }

  const blocked = quote && quote.status !== "ok" ? quote.reason : null;

  return (
    <main className="mx-auto max-w-md pb-40">
      {header}
      <section className="px-5 pb-5 pt-5">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Tell us about yours</h1>
        <p className="text-sm text-muted">Be honest. The shop checks it before the swap, and the price holds if it matches.</p>
      </section>

      <Field n={1} title="What are you swapping in?">
        {brands.length === 0 ? (
          <p className="text-sm text-muted">This shop hasn&apos;t set swap prices yet.</p>
        ) : (
          <>
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              {brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrand(b)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${brand === b ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"}`}
                >
                  {b}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {PHONES.filter((p) => groupOf(p) === brand && buyable.has(p.id)).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pickModel(p.id)}
                  aria-pressed={modelId === p.id}
                  className={`flex items-center gap-2 rounded-2xl border p-2 text-left text-sm transition ${
                    modelId === p.id ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"
                  }`}
                >
                  <PhoneArt modelId={p.id} colour="grey" className="h-9 shrink-0" decorative />
                  <span className="font-medium leading-tight">{p.name}</span>
                </button>
              ))}
            </div>
            {model && (
              <div className="mt-4">
                <div className="mb-2 text-xs font-medium text-muted">Storage</div>
                <div className="flex flex-wrap gap-2">
                  {(buyable.get(model.id) ?? []).map((gb) => (
                    <button
                      key={gb}
                      type="button"
                      onClick={() => setStorageGb(gb)}
                      className={`rounded-full border px-4 py-2 text-sm font-medium ${storageGb === gb ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"}`}
                    >
                      {storageLabel(gb)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <a href={waLink(shop.whatsapp, `Hi ${shop.name}, do you take my ${word} in a swap? It isn't on your list.`)} className="mt-4 inline-block text-xs font-medium text-brand underline underline-offset-2">
              Mine isn&apos;t listed
            </a>
          </>
        )}
      </Field>

      <Field
        n={2}
        title="Battery health"
        hint={
          !model
            ? "Pick your model above to see where to find this. Not sure? Tap “I don't know” and the shop will check it."
            : kind === "laptop"
            ? "On your Mac: System Settings, then Battery, then the (i) next to Battery Health. Use the Maximum Capacity figure."
            : kind === "tablet"
              ? "Most iPads don't show this. Tap “I don't know” and the shop will check it."
              : model?.brand === "Apple"
                ? "On your iPhone: Settings, then Battery, then Battery Health."
                : "Most Android phones don't show this. Tap “I don't know” and the shop will check it."
        }
      >
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={battery}
              disabled={batteryUnknown}
              onChange={(e) => setBattery(e.target.value.slice(0, 3))}
              placeholder="e.g. 86"
              className="num h-12 w-full rounded-2xl border border-line bg-card px-4 pr-10 text-lg outline-none focus:border-ink disabled:opacity-40"
              aria-label="Battery health in percent"
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">%</span>
          </div>
          <button
            type="button"
            onClick={() => setBatteryUnknown((v) => !v)}
            aria-pressed={batteryUnknown}
            className={`rounded-2xl border px-4 text-sm font-medium ${batteryUnknown ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"}`}
          >
            I don&apos;t know
          </button>
        </div>
      </Field>

      <Field n={3} title="Screen">
        <Choice<ScreenCondition>
          value={screen}
          onChange={setScreen}
          options={[
            { value: "perfect", label: "Perfect", hint: "No marks" },
            { value: "scratches", label: "Scratches", hint: "Light marks" },
            { value: "cracked", label: "Cracked", hint: "Any crack" },
            { value: "replaced", label: "Replaced", hint: "Not the original" },
          ]}
        />
      </Field>

      <Field n={4} title={kind === "laptop" ? "Casing and hinge" : "Body"}>
        <Choice<BodyCondition>
          value={body}
          onChange={setBody}
          cols={3}
          options={[
            { value: "clean", label: "Clean" },
            { value: "dents", label: "Dents" },
            { value: "cracked_back", label: kind === "laptop" ? "Cracked or loose" : kind === "tablet" ? "Cracked or bent" : "Cracked back" },
          ]}
        />
      </Field>

      <Field n={5} title={model?.biometric === "fingerprint" ? "Does the fingerprint work?" : `Does ${model ? biometricName(model) : "Face ID"} work?`}>
        <Choice<boolean> value={biometricWorks} onChange={setBiometricWorks} options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]} />
      </Field>

      <Field n={6} title={model?.brand === "Apple" ? "Have you signed out of iCloud?" : "Have you removed your Google account?"} hint={`The shop can't take a ${word} that is still locked to your account.`}>
        <Choice<boolean>
          value={accountRemoved}
          onChange={setAccountRemoved}
          options={[
            { value: true, label: "Yes", hint: "Or I will before I come" },
            { value: false, label: "Not yet" },
          ]}
        />
      </Field>

      <Field n={7} title="Has it been opened or repaired?">
        <Choice<boolean> value={repaired} onChange={setRepaired} options={[{ value: false, label: "Never" }, { value: true, label: "Yes" }]} />
      </Field>

      <Field n={8} title="Do you have the box?">
        <Choice<boolean> value={hasBox} onChange={setHasBox} options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]} />
      </Field>

      {blocked && (
        <section className="px-5">
          <div className="rounded-3xl bg-warn-soft p-4 text-sm text-warn">{blocked}</div>
        </section>
      )}

      <BottomBar>
        {quote?.status === "ok" ? (
          <>
            <TopUp value={quote.topUp} />
            <button
              type="button"
              onClick={() => {
                setStep("compare");
                window.scrollTo({ top: 0 });
              }}
              className="h-14 flex-1 rounded-2xl bg-lime font-semibold text-night transition active:scale-[0.98]"
            >
              Compare and get quote
            </button>
          </>
        ) : blocked ? (
          <a
            href={waLink(shop.whatsapp, `Hi ${shop.name}, I want to swap for the ${target.name} ${storageLabel(item.storageGb)}.`)}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-night"
          >
            <WhatsAppIcon /> Ask the shop on WhatsApp
          </a>
        ) : (
          <div className="flex h-14 flex-1 items-center justify-between rounded-2xl bg-card px-4 text-sm">
            <span className="text-muted">Answer all 8 to see your top-up</span>
            <span className="num font-bold">
              {done}/{answers.length}
            </span>
          </div>
        )}
      </BottomBar>
    </main>
  );
}

function Line({ label, value, tone, bold }: { label: string; value: string; tone?: "warn"; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${bold ? "font-semibold" : ""}`}>
      <span className={tone === "warn" ? "text-muted" : ""}>{label}</span>
      <span className={`num shrink-0 ${tone === "warn" ? "text-warn" : ""}`}>{value}</span>
    </div>
  );
}

function TopUp({ value }: { value: number }) {
  return (
    <div className="shrink-0 rounded-2xl bg-lime px-4 py-2 text-night">
      <div className="text-[11px] font-semibold">{value >= 0 ? "Top-up" : "Shop pays you"}</div>
      <div className="num text-xl font-extrabold leading-tight">{formatNaira(Math.abs(value))}</div>
    </div>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-2 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">{children}</div>
    </div>
  );
}
