"use client";

import { useMemo, useState, useTransition } from "react";
import { inputCls } from "@/components/form";
import { groupOf, groupsFor, modelsFor, storageLabel } from "@/lib/phones";
import { DEDUCTION_KEYS, DEDUCTION_LABELS, cashSettings, formatNaira, valueKey, type Deduction, type SwapRules } from "@/lib/quote";
import { saveRules } from "../../actions";

const digits = (s: string) => s.replace(/[^\d]/g, "");

export function RulesEditor({ initial, initialQuery = "" }: { initial: SwapRules; initialQuery?: string }) {
  const all = useMemo(() => modelsFor(initial.customModels), [initial.customModels]);
  const GROUPS = useMemo(() => groupsFor(all), [all]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial.values).map(([k, v]) => [k, String(v)])),
  );
  const [deductions, setDeductions] = useState(initial.deductions);
  const [floor, setFloor] = useState(String(initial.floorPercent));
  const [roundTo, setRoundTo] = useState(initial.roundTo);
  const [brand, setBrand] = useState<string>("All");
  const [query, setQuery] = useState(initialQuery);
  const [buysForCash, setBuysForCash] = useState(() => cashSettings(initial).on);
  const [cashPercent, setCashPercent] = useState(() => String(cashSettings(initial).percent));
  const [onlyPriced, setOnlyPriced] = useState(() => Object.keys(initial.values).length > 0);
  const [msg, setMsg] = useState<{ error?: string; ok?: string }>();
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();

  const priced = Object.values(values).filter((v) => Number(v) > 0).length;
  const models = useMemo(
    () =>
      all.filter(
        (p) =>
          (brand === "All" || groupOf(p) === brand) &&
          p.name.toLowerCase().includes(query.toLowerCase()) &&
          (!onlyPriced || query !== "" || p.storages.some((gb) => Number(values[valueKey(p.id, gb)]) > 0)),
      ),
    [all, brand, query, onlyPriced, values],
  );

  function touch() {
    setDirty(true);
    setMsg(undefined);
  }

  function setDeduction(k: (typeof DEDUCTION_KEYS)[number], d: Deduction) {
    setDeductions((prev) => ({ ...prev, [k]: d }));
    touch();
  }

  function save() {
    const rules: SwapRules = {
      values: Object.fromEntries(Object.entries(values).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Number(v)])),
      deductions,
      floorPercent: Number(floor) || 0,
      roundTo,
      buysForCash,
      cashPercent: Number(cashPercent) || 90,
    };
    start(async () => {
      const r = await saveRules(rules);
      if (r.ok) {
        setDirty(false);
        setMsg({ ok: "Saved. New quotes use these prices." });
      } else setMsg({ error: r.error });
    });
  }

  return (
    <div className="pb-10">
      <section className="mt-5">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {["All", ...GROUPS].map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBrand(b)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${brand === b ? "bg-lime text-night" : "border border-line bg-card"}`}
            >
              {b}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search models" className={`${inputCls} py-2.5`} aria-label="Search models" />
          <label className="flex shrink-0 items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={onlyPriced} onChange={(e) => setOnlyPriced(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
            Priced ({priced})
          </label>
        </div>

        <ul className="mt-3 space-y-2">
          {models.map((p) => (
            <li key={p.id} className="rounded-3xl glass p-3">
              <div className="text-sm font-semibold">
                {p.name} <span className="font-normal text-muted">· {p.year}</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {p.storages.map((gb) => {
                  const k = valueKey(p.id, gb);
                  return (
                    <label key={gb} className="flex items-center gap-1.5 rounded-2xl border border-line bg-paper px-2.5 py-2">
                      <span className="w-10 shrink-0 text-xs font-semibold text-muted">{storageLabel(gb)}</span>
                      <span className="text-xs text-muted">₦</span>
                      <input
                        inputMode="numeric"
                        value={values[k] ? Number(values[k]).toLocaleString("en-NG") : ""}
                        onChange={(e) => {
                          setValues((v) => ({ ...v, [k]: digits(e.target.value) }));
                          touch();
                        }}
                        placeholder="none"
                        aria-label={`${p.name} ${storageLabel(gb)} value`}
                        className="num w-full min-w-0 bg-transparent text-sm font-semibold outline-none placeholder:font-normal placeholder:text-muted/70"
                      />
                    </label>
                  );
                })}
              </div>
            </li>
          ))}
          {onlyPriced && !query && (
            <li>
              <button type="button" onClick={() => setOnlyPriced(false)} className="w-full rounded-3xl border border-dashed border-ink/30 p-4 text-sm font-semibold">
                + Price another model
              </button>
            </li>
          )}
          {models.length === 0 && <li className="rounded-3xl border border-dashed border-line p-6 text-center text-sm text-muted">No models match.</li>}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold tracking-tight">Deductions</h2>
        <p className="mt-1 text-sm text-muted">Taken off the clean price when the customer says their device has this. Set 0 to ignore.</p>
        <ul className="mt-3 divide-y divide-line rounded-3xl glass">
          {DEDUCTION_KEYS.map((k) => {
            const d = deductions[k] ?? { kind: "amount", value: 0 };
            return (
              <li key={k} className="flex items-center gap-2 px-4 py-3">
                <span className="min-w-0 flex-1 text-sm">{DEDUCTION_LABELS[k]}</span>
                <div className="flex overflow-hidden rounded-full border border-line text-xs font-bold">
                  {(["amount", "percent"] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setDeduction(k, { kind, value: d.value })}
                      aria-pressed={d.kind === kind}
                      className={`px-2.5 py-1 ${d.kind === kind ? "bg-lime text-night" : ""}`}
                    >
                      {kind === "amount" ? "₦" : "%"}
                    </button>
                  ))}
                </div>
                <input
                  inputMode="numeric"
                  value={d.kind === "amount" ? (d.value ? d.value.toLocaleString("en-NG") : "") : String(d.value || "")}
                  onChange={(e) => setDeduction(k, { kind: d.kind, value: Number(digits(e.target.value)) || 0 })}
                  aria-label={`${DEDUCTION_LABELS[k]} deduction`}
                  placeholder="0"
                  className="num w-24 rounded-xl border border-line bg-paper px-2 py-1.5 text-right text-sm font-semibold outline-none focus:border-ink"
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <label className="rounded-3xl glass p-4">
          <span className="block text-sm font-semibold">Lowest value</span>
          <span className="block text-xs text-muted">% of clean price, however bad</span>
          <div className="mt-2 flex items-center gap-1">
            <input inputMode="numeric" value={floor} onChange={(e) => { setFloor(digits(e.target.value).slice(0, 3)); touch(); }} className="num w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-sm font-semibold outline-none" />
            <span className="text-sm font-semibold">%</span>
          </div>
        </label>
        <label className="rounded-3xl glass p-4">
          <span className="block text-sm font-semibold">Round down to</span>
          <span className="block text-xs text-muted">Keeps quotes neat</span>
          <select value={roundTo} onChange={(e) => { setRoundTo(Number(e.target.value)); touch(); }} className="mt-2 w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-sm font-semibold">
            {[1, 1000, 5000, 10000].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "No rounding" : formatNaira(n)}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="mt-6 rounded-3xl glass p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Cash offers</h2>
            <p className="text-xs text-muted">Let people sell you a device outright, not only swap it.</p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={buysForCash} onChange={(e) => { setBuysForCash(e.target.checked); touch(); }} className="size-4 accent-[var(--color-brand)]" />
            {buysForCash ? "On" : "Off"}
          </label>
        </div>
        {buysForCash && (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <span className="flex-1">Pay this % of the swap value</span>
            <input
              inputMode="numeric"
              value={cashPercent}
              onChange={(e) => { setCashPercent(digits(e.target.value).slice(0, 3)); touch(); }}
              aria-label="Cash offer percent"
              className="num w-16 rounded-xl border border-line bg-paper px-2 py-1.5 text-right text-sm font-semibold outline-none focus:border-ink"
            />
            <span className="font-semibold">%</span>
          </label>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-[68px] z-10 px-5 pb-3">
        <div className="mx-auto max-w-md">
          {msg && (
            <p role={msg.error ? "alert" : "status"} className={`mb-2 rounded-2xl px-4 py-2.5 text-sm font-semibold ${msg.error ? "bg-warn-soft text-warn" : "bg-lime text-night"}`}>
              {msg.error ?? msg.ok}
            </p>
          )}
          {(dirty || pending) && (
            <button
              type="button"
              onClick={save}
              disabled={pending}
              className="w-full rounded-full bg-lime px-5 py-3.5 text-base font-semibold text-night shadow-lg transition active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? "Saving…" : "Save prices"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
