"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PhoneArt } from "@/components/phone-art";
import { waLink, WhatsAppIcon } from "@/components/ui";
import { createQuote, recordDemand } from "@/app/actions";
import { LangToggle } from "@/components/lang-toggle";
import { dict, localNotes, type Dict, type Lang } from "@/lib/i18n";
import { checkDeviceId, idHint, idLabel } from "@/lib/imei";
import { compareRows, phoneTitle } from "@/lib/compare";
import { biometricName, deviceWord, getPhone, groupOf, kindOf, modelsFor, storageLabel, type PhoneModel } from "@/lib/phones";
import {
  computeCashOffer,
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
  lang,
}: {
  shop: { slug: string; name: string; whatsapp: string };
  item: Item | null; // null: the customer is selling for cash
  rules: SwapRules;
  lang: Lang;
}) {
  const router = useRouter();
  const t = dict(lang);
  // Built-in models plus the ones this shop added itself.
  const all = useMemo(() => modelsFor(rules.customModels), [rules.customModels]);
  const target = item ? getPhone(item.modelId) : undefined;

  // Only models and storage sizes this shop takes in swaps.
  const buyable = useMemo(() => {
    const out = new Map<string, number[]>();
    for (const key of Object.keys(rules.values)) {
      if (!(rules.values[key] > 0)) continue;
      const [id, gb] = key.split(":");
      if (!all.some((m) => m.id === id)) continue;
      out.set(id, [...(out.get(id) ?? []), Number(gb)].sort((a, b) => a - b));
    }
    return out;
  }, [all, rules.values]);
  // Start on the group that matches what they want, e.g. iPad for an iPad, and show that chip first.
  const allGroups = useMemo(() => Array.from(new Set(all.filter((p) => buyable.has(p.id)).map(groupOf))), [all, buyable]);
  const sameKind = target && all.find((p) => buyable.has(p.id) && kindOf(p) === kindOf(target));
  const startGroup = target && allGroups.includes(groupOf(target)) ? groupOf(target) : sameKind ? groupOf(sameKind) : allGroups[0];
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
  const [imei, setImei] = useState("");
  const [photos, setPhotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [askOpen, setAskOpen] = useState(false);
  const [step, setStep] = useState<"form" | "compare">("form");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const model = modelId ? getPhone(modelId) : undefined;
  const word = model ? deviceWord(model) : "device";
  const kind = model ? kindOf(model) : "phone";
  const batteryNum = battery === "" ? NaN : Number(battery);
  const batteryOk = batteryUnknown || (Number.isFinite(batteryNum) && batteryNum >= 1 && batteryNum <= 100);

  const idCheck = checkDeviceId(imei, model);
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
        imei: idCheck.ok ? idCheck.value : null,
      }
    : null;
  const quote = phone ? (item ? computeQuote(item.price, phone, rules) : computeCashOffer(phone, rules)) : null;

  const pickModel = (id: string) => {
    setModelId(id);
    const sizes = buyable.get(id) ?? [];
    setStorageGb(sizes.length === 1 ? sizes[0] : null);
  };

  const submit = () => {
    if (!phone) return;
    if (!idCheck.ok) {
      setError(idCheck.error);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await createQuote({ shopSlug: shop.slug, stockId: item?.id ?? null, phone, customerName: name });
      if (!res.ok) {
        setError(res.error);
        // The message sits above the bottom bar, so bring it into view.
        requestAnimationFrame(() => document.getElementById("quote-error")?.scrollIntoView({ behavior: "smooth", block: "center" }));
        return;
      }
      // Photos go up one at a time after the quote exists. A failed upload doesn't lose the quote.
      for (const p of photos) {
        try {
          await fetch(`/api/quotes/${res.id}/photos`, { method: "POST", headers: { "x-upload-token": res.uploadToken, "content-type": "image/jpeg" }, body: p.blob });
        } catch {
          break;
        }
      }
      router.push(`/q/${res.id}`);
    });
  };

  const header = (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-3 px-5 py-3">
        {step === "form" ? (
          <Link href={item ? `/s/${shop.slug}/${item.id}` : `/s/${shop.slug}`} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card" aria-label="Back">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
        ) : (
          <button type="button" onClick={() => setStep("form")} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card" aria-label="Back to your details">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs text-muted">{item ? t.swappingFor : t.sellingTo}</div>
          <div className="truncate text-sm font-semibold">
            {item ? `${phoneTitle(item.modelId, item.storageGb)} · ${formatNaira(item.price)}` : shop.name}
          </div>
        </div>
        {item ? <PhoneArt modelId={item.modelId} colour={item.colour} className="h-11 shrink-0" /> : <LangToggle lang={lang} />}
      </div>
      {step === "form" && (
        <div className="h-1 bg-line">
          <div className="h-1 bg-brand transition-all" style={{ width: `${(done / answers.length) * 100}%` }} />
        </div>
      )}
    </header>
  );

  if (item?.sold) {
    return (
      <main className="mx-auto max-w-md">
        {header}
        <div className="p-8 text-center">
          <p className="font-semibold">{t.justSold(target ? deviceWord(target) : "item")}</p>
          <Link href={`/s/${shop.slug}`} className="mt-4 inline-block rounded-2xl bg-lime px-5 py-3 text-sm font-semibold text-night">
            {t.seeElse}
          </Link>
        </div>
      </main>
    );
  }

  if (step === "compare" && phone && quote?.status === "ok") {
    const yourWord = deviceWord(getPhone(phone.modelId));
    const lineLabel = (l: { key: string; label: string }) => (t.lines?.[l.key as keyof NonNullable<Dict["lines"]>] ?? l.label);
    const breakdown = (
      <section className="mt-5 px-5">
        <h2 className="mb-2 font-display text-base font-bold">{item ? t.howWeGot : t.howWeGotSell}</h2>
        <div className="space-y-2 rounded-3xl glass p-4 text-sm">
          <Line label={t.clean(phoneTitle(phone.modelId, phone.storageGb))} value={formatNaira(quote.cleanValue)} />
          {quote.lines.map((l) => (
            <Line key={l.key} label={lineLabel(l)} value={`${l.amount >= 0 ? "−" : "+"} ${formatNaira(Math.abs(l.amount))}`} tone="warn" />
          ))}
          <div className="border-t border-dashed border-line pt-2">
            <Line label={t.yourValue(yourWord)} value={formatNaira(quote.tradeInValue)} bold />
          </div>
          {item && target && <Line label={t.priceOf(target.name)} value={formatNaira(item.price)} />}
        </div>
      </section>
    );
    const finish = (
      <>
        <section className="mt-5 px-5">
          <label className="block text-sm font-semibold" htmlFor="name">
            {t.yourName} <span className="font-normal text-muted">{t.yourNameHint}</span>
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Chidera"
            className="mt-2 h-12 w-full rounded-2xl border border-line bg-card px-4 text-base outline-none focus:border-ink"
          />
          <p className="mt-3 text-xs text-muted">{localNotes(quote.notes, t, yourWord).join(" ")}</p>
          {error && <p id="quote-error" role="alert" className="mt-3 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-warn">{error}</p>}
        </section>

        <BottomBar>
          <TopUp value={quote.topUp} t={t} />
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="h-14 flex-1 rounded-2xl bg-lime font-semibold text-night transition active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? t.saving : item ? t.getLink : t.getOfferLink}
          </button>
        </BottomBar>
      </>
    );

    if (!item) {
      return (
        <main className="mx-auto max-w-md pb-40">
          {header}
          <section className="px-5 pt-5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight">{t.cashOfferTitle}</h1>
          </section>
          <section className="mx-5 mt-4 grid grid-cols-[auto_1fr] items-center gap-4 rounded-3xl glass p-4">
            <PhoneArt modelId={phone.modelId} colour="grey" className="h-24" />
            <div>
              <div className="text-xs text-muted">{t.yourDevice(yourWord)}</div>
              <div className="font-semibold leading-tight">{phoneTitle(phone.modelId, phone.storageGb)}</div>
              <div className="num mt-2 text-3xl font-extrabold text-lime">{formatNaira(quote.tradeInValue)}</div>
            </div>
          </section>
          {breakdown}
          {finish}
        </main>
      );
    }

    const rows = compareRows(
      { modelId: phone.modelId, storageGb: phone.storageGb, batteryHealth: phone.batteryHealth },
      { modelId: item.modelId, storageGb: item.storageGb, batteryHealth: item.grade === "new" ? 100 : item.batteryHealth },
    );
    const gains = rows.filter((r) => r.gain).length;
    return (
      <main className="mx-auto max-w-md pb-40">
        {header}
        <section className="px-5 pt-5">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">{t.sideBySide}</h1>
          <p className="text-sm text-muted">{gains > 0 ? t.gainOn(gains, rows.length) : t.howCompare}</p>
        </section>

        <section className="mt-4 grid grid-cols-2 gap-3 px-5">
          {[
            { label: t.yourDevice(yourWord), id: phone.modelId, gb: phone.storageGb, colour: "", tone: "glass" },
            { label: t.youGet, id: item.modelId, gb: item.storageGb, colour: item.colour, tone: "border border-lime/40 bg-lime/10" },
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

        {breakdown}
        {finish}
      </main>
    );
  }

  const blocked = quote && quote.status !== "ok" ? quote.reason : null;
  const s = t.screenOpts;

  return (
    <main className="mx-auto max-w-md pb-40">
      {header}
      <section className="px-5 pb-5 pt-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">{t.tellUs}</h1>
          {item && <LangToggle lang={lang} />}
        </div>
        <p className="text-sm text-muted">{item ? t.tellUsHint : t.tellUsSellHint}</p>
      </section>

      <Field n={1} title={item ? t.q1 : t.q1Sell}>
        {brands.length === 0 ? (
          <p className="text-sm text-muted">{t.noPrices}</p>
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
              {all.filter((p) => groupOf(p) === brand && buyable.has(p.id)).map((p) => (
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
                <div className="mb-2 text-xs font-medium text-muted">{t.storage}</div>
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
          </>
        )}
        {askOpen ? (
          <AskPanel shop={shop} buyable={buyable} all={all} t={t} onClose={() => setAskOpen(false)} />
        ) : (
          <button type="button" onClick={() => setAskOpen(true)} className="mt-4 inline-block text-xs font-medium text-brand underline underline-offset-2">
            {t.notListed}
          </button>
        )}
      </Field>

      <Field
        n={2}
        title={t.batteryTitle}
        hint={
          !model
            ? t.batteryPickFirst
            : kind === "laptop"
              ? t.batteryMac
              : kind === "tablet"
                ? t.batteryIpad
                : model.brand === "Apple"
                  ? t.batteryIphone
                  : t.batteryAndroid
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
            {t.dontKnow}
          </button>
        </div>
      </Field>

      <Field n={3} title={t.screen}>
        <Choice<ScreenCondition>
          value={screen}
          onChange={setScreen}
          options={[
            { value: "perfect", label: s.perfect[0], hint: s.perfect[1] },
            { value: "scratches", label: s.scratches[0], hint: s.scratches[1] },
            { value: "cracked", label: s.cracked[0], hint: s.cracked[1] },
            { value: "replaced", label: s.replaced[0], hint: s.replaced[1] },
          ]}
        />
      </Field>

      <Field n={4} title={kind === "laptop" ? t.casing : t.body}>
        <Choice<BodyCondition>
          value={body}
          onChange={setBody}
          cols={3}
          options={[
            { value: "clean", label: t.bodyClean },
            { value: "dents", label: t.bodyDents },
            { value: "cracked_back", label: kind === "laptop" ? t.bodyCrackedLaptop : kind === "tablet" ? t.bodyCrackedTablet : t.bodyCrackedPhone },
          ]}
        />
      </Field>

      <Field n={5} title={model?.biometric === "fingerprint" ? t.fingerprintWorks : t.biometricWorks(model ? biometricName(model) : "Face ID")}>
        <Choice<boolean> value={biometricWorks} onChange={setBiometricWorks} options={[{ value: true, label: t.yes }, { value: false, label: t.no }]} />
      </Field>

      <Field n={6} title={model?.brand === "Apple" ? t.icloud : t.google} hint={t.lockedHint(word)}>
        <Choice<boolean>
          value={accountRemoved}
          onChange={setAccountRemoved}
          options={[
            { value: true, label: t.yes, hint: t.willBefore },
            { value: false, label: t.notYet },
          ]}
        />
      </Field>

      <Field n={7} title={t.repaired}>
        <Choice<boolean> value={repaired} onChange={setRepaired} options={[{ value: false, label: t.never }, { value: true, label: t.yes }]} />
      </Field>

      <Field n={8} title={t.box}>
        <Choice<boolean> value={hasBox} onChange={setHasBox} options={[{ value: true, label: t.yes }, { value: false, label: t.no }]} />
      </Field>

      <section className="rise border-t border-line px-5 py-5">
        <label htmlFor="imei" className="font-semibold leading-tight">
          {t.idTitle(idLabel(model))}
        </label>
        <p className="mt-0.5 text-xs text-muted">
          {idHint(model)} {t.idWhy}
        </p>
        <input
          id="imei"
          value={imei}
          onChange={(e) => setImei(e.target.value.slice(0, 20))}
          inputMode={!model || kind === "phone" ? "numeric" : "text"}
          autoCapitalize="characters"
          autoComplete="off"
          placeholder={!model || kind === "phone" ? "15 digits" : "e.g. C02XK1ZJHV2Q"}
          className="num mt-3 h-12 w-full rounded-2xl border border-line bg-card px-4 text-base tracking-wide outline-none focus:border-ink"
        />
        {imei && !idCheck.ok && <p className="mt-2 text-xs text-warn">{idCheck.error}</p>}
      </section>

      <PhotoPicker photos={photos} setPhotos={setPhotos} t={t} />

      {blocked && (
        <section className="px-5">
          <div className="rounded-3xl bg-warn-soft p-4 text-sm text-warn">{blocked}</div>
        </section>
      )}

      <BottomBar>
        {quote?.status === "ok" ? (
          <>
            <TopUp value={quote.topUp} t={t} />
            <button
              type="button"
              onClick={() => {
                if (!idCheck.ok) {
                  document.getElementById("imei")?.focus();
                  return;
                }
                setStep("compare");
                window.scrollTo({ top: 0 });
              }}
              className="h-14 flex-1 rounded-2xl bg-lime font-semibold text-night transition active:scale-[0.98]"
            >
              {item ? t.compareCta : t.offerCta}
            </button>
          </>
        ) : blocked ? (
          <a
            href={waLink(
              shop.whatsapp,
              item && target ? `Hi ${shop.name}, I want to swap for the ${target.name} ${storageLabel(item.storageGb)}.` : `Hi ${shop.name}, I want to sell my ${model?.name ?? word}.`,
            )}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-night"
          >
            <WhatsAppIcon /> {t.askShop}
          </a>
        ) : (
          <div className="flex h-14 flex-1 items-center justify-between rounded-2xl bg-card px-4 text-sm">
            <span className="text-muted">{item ? t.answerAllSwap : t.answerAllSell}</span>
            <span className="num font-bold">
              {done}/{answers.length}
            </span>
          </div>
        )}
      </BottomBar>
    </main>
  );
}

// "Mine isn't listed": the customer names their model so the shop sees what to price next.
function AskPanel({
  shop,
  buyable,
  all,
  t,
  onClose,
}: {
  shop: { slug: string; name: string; whatsapp: string };
  buyable: Map<string, number[]>;
  all: PhoneModel[];
  t: Dict;
  onClose: () => void;
}) {
  const [pick, setPick] = useState("");
  const [gb, setGb] = useState("");
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const model = pick && pick !== "other" ? getPhone(pick) : undefined;
  // Every model and size the shop has no price for.
  const unpriced = all.filter((p) => p.storages.some((g) => !(buyable.get(p.id) ?? []).includes(g)));
  const groups = Array.from(new Set(unpriced.map(groupOf)));
  const sizes = model ? model.storages.filter((g) => !(buyable.get(model.id) ?? []).includes(g)) : [];
  const label = model ? `${model.name}${gb ? ` ${storageLabel(Number(gb))}` : ""}` : text.trim();

  const send = () => {
    setErr(null);
    start(async () => {
      const r = await recordDemand({ shopSlug: shop.slug, modelId: model?.id ?? null, storageGb: gb ? Number(gb) : null, text });
      if (r.ok) setSent(true);
      else setErr(r.error ?? "Something went wrong.");
    });
  };

  const wa = (
    <a
      href={waLink(shop.whatsapp, `Hi ${shop.name}, do you take my ${label || "device"} in a swap? It isn't on your list.`)}
      className="mt-3 flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-semibold text-night"
    >
      <WhatsAppIcon /> {t.askWhatsApp}
    </a>
  );

  if (sent) {
    return (
      <div className="mt-4 rounded-3xl border border-lime/30 bg-lime/5 p-4 text-sm">
        <p>{t.askThanks}</p>
        {wa}
      </div>
    );
  }

  const field = "h-11 w-full rounded-2xl border border-line bg-card px-3 text-sm outline-none focus:border-ink";
  return (
    <div className="mt-4 space-y-2 rounded-3xl glass p-4 text-sm">
      <div className="font-semibold">{t.askTitle}</div>
      <select aria-label={t.askPick} value={pick} onChange={(e) => { setPick(e.target.value); setGb(""); }} className={field}>
        <option value="">{t.askPick}</option>
        {groups.map((g) => (
          <optgroup key={g} label={g}>
            {unpriced.filter((p) => groupOf(p) === g).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </optgroup>
        ))}
        <option value="other">{t.askOther}</option>
      </select>
      {model && sizes.length > 0 && (
        <select aria-label={t.storage} value={gb} onChange={(e) => setGb(e.target.value)} className={field}>
          <option value="">{t.storage}</option>
          {sizes.map((g) => (
            <option key={g} value={g}>{storageLabel(g)}</option>
          ))}
        </select>
      )}
      {pick === "other" && (
        <input value={text} onChange={(e) => setText(e.target.value.slice(0, 60))} placeholder={t.askType} aria-label={t.askType} className={field} />
      )}
      {err && <p className="text-xs text-warn">{err}</p>}
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onClose} className="h-11 rounded-2xl border border-line px-4 font-medium">
          {t.cancel}
        </button>
        <button
          type="button"
          onClick={send}
          disabled={pending || (!model && text.trim().length < 2)}
          className="h-11 flex-1 rounded-2xl bg-lime font-semibold text-night disabled:opacity-50"
        >
          {t.askSend}
        </button>
      </div>
    </div>
  );
}

// Shrink a photo in the browser so it uploads fast on mobile data.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("photo"))), "image/jpeg", 0.8));
}

function PhotoPicker({
  photos,
  setPhotos,
  t,
}: {
  photos: { blob: Blob; url: string }[];
  setPhotos: (fn: (p: { blob: Blob; url: string }[]) => { blob: Blob; url: string }[]) => void;
  t: Dict;
}) {
  const input = useRef<HTMLInputElement>(null);
  const add = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) continue;
      try {
        const blob = await shrink(f);
        setPhotos((p) => (p.length >= 3 ? p : [...p, { blob, url: URL.createObjectURL(blob) }]));
      } catch {
        /* unreadable photo: skip it */
      }
    }
  };
  return (
    <section className="rise border-t border-line px-5 py-5">
      <div className="font-semibold leading-tight">{t.photosTitle}</div>
      <p className="mt-0.5 text-xs text-muted">{t.photosHint}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {photos.map((p, i) => (
          <div key={p.url} className="relative aspect-square overflow-hidden rounded-2xl border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className="size-full object-cover" />
            <button
              type="button"
              aria-label={t.removePhoto}
              onClick={() => setPhotos((list) => list.filter((_, j) => j !== i))}
              className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-night/80 text-ink"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        ))}
        {photos.length < 3 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="grid aspect-square place-items-center rounded-2xl border border-dashed border-line bg-card text-xs font-medium text-muted"
          >
            <span className="grid place-items-center gap-1">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
              {t.addPhoto}
            </span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
    </section>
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

function TopUp({ value, t }: { value: number; t: Dict }) {
  return (
    <div className="shrink-0 rounded-2xl bg-lime px-4 py-2 text-night">
      <div className="text-[11px] font-semibold">{value >= 0 ? t.topUp : t.shopPays}</div>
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
