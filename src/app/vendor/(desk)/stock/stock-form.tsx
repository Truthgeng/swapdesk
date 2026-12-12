"use client";

import { useMemo, useState } from "react";
import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { PhoneArt } from "@/components/phone-art";
import { GROUPS, PHONES, groupOf, storageLabel } from "@/lib/phones";
import { GRADE_LABELS, type Grade, type StockItem } from "@/lib/types";
import { saveStock } from "../../actions";

export function StockForm({ item }: { item?: StockItem }) {
  const { state, onSubmit, pending } = useFormAction(saveStock);
  const [modelId, setModelId] = useState(item?.modelId ?? "");
  const [grade, setGrade] = useState<Grade>(item?.grade ?? "uk_used");
  const [colour, setColour] = useState(item?.colour ?? "");
  const model = useMemo(() => PHONES.find((p) => p.id === modelId), [modelId]);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid h-40 place-items-center rounded-3xl bg-card">
        {model ? <PhoneArt modelId={model.id} colour={colour} className="h-32 drop-shadow-md" decorative /> : <span className="text-sm text-muted">Pick a phone, iPad or MacBook</span>}
      </div>
      <Field label="Model">
        <select name="modelId" required value={modelId} onChange={(e) => setModelId(e.target.value)} className={inputCls}>
          <option value="">Choose…</option>
          {GROUPS.map((b) => (
            <optgroup key={b} label={b}>
              {PHONES.filter((p) => groupOf(p) === b).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <Field label="Storage">
        <select name="storageGb" required defaultValue={item?.storageGb ?? ""} key={modelId} className={inputCls} disabled={!model}>
          <option value="">Choose…</option>
          {model?.storages.map((gb) => (
            <option key={gb} value={gb}>
              {storageLabel(gb)}
            </option>
          ))}
        </select>
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Condition</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(GRADE_LABELS) as Grade[]).map((g) => (
            <label key={g} className={`cursor-pointer rounded-2xl border px-2 py-3 text-center text-sm font-semibold ${grade === g ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"}`}>
              <input type="radio" name="grade" value={g} checked={grade === g} onChange={() => setGrade(g)} className="sr-only" />
              {GRADE_LABELS[g]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Price (₦)">
        <input name="price" required inputMode="numeric" defaultValue={item?.price ?? ""} placeholder="650000" className={`${inputCls} num`} />
      </Field>
      {grade !== "new" && (
        <Field label="Battery health (%)" hint="Leave empty if you haven't checked.">
          <input name="batteryHealth" inputMode="numeric" defaultValue={item?.batteryHealth ?? ""} placeholder="89" className={`${inputCls} num`} />
        </Field>
      )}
      <Field label="Colour">
        <input name="colour" maxLength={40} value={colour} onChange={(e) => setColour(e.target.value)} placeholder="Midnight" className={inputCls} />
      </Field>
      <Field label="Note for customers" hint="Optional. Shown on the item's page.">
        <input name="note" maxLength={140} defaultValue={item?.note ?? ""} placeholder="Comes with charger" className={inputCls} />
      </Field>
      <FormMessage state={state} />
      <Submit busy={pending}>{item ? "Save changes" : "Add to stock"}</Submit>
    </form>
  );
}
