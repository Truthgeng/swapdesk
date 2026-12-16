"use client";

import { useState } from "react";
import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { CUSTOM_STORAGES } from "@/lib/custom-models";
import { storageLabel, type DeviceKind, type PhoneModel } from "@/lib/phones";
import { saveCustomModel } from "../../actions";

const KINDS: { value: DeviceKind; label: string }[] = [
  { value: "phone", label: "Phone" },
  { value: "tablet", label: "Tablet / iPad" },
  { value: "laptop", label: "Laptop / MacBook" },
];

export function ModelForm({ model, startName, next }: { model?: PhoneModel; startName?: string; next: "stock" | "rules" }) {
  const { state, onSubmit, pending } = useFormAction(saveCustomModel);
  const [kind, setKind] = useState<DeviceKind>(model?.kind ?? "phone");
  const [sizes, setSizes] = useState<number[]>(model?.storages ?? [128, 256]);
  const toggle = (g: number) => setSizes((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]));
  const battery = model?.batteryMah ?? model?.batteryWh ?? "";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {model && <input type="hidden" name="id" value={model.id} />}
      <input type="hidden" name="next" value={next} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Type</legend>
        <div className="grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <label key={k.value} className={`cursor-pointer rounded-2xl border px-2 py-3 text-center text-sm font-semibold ${kind === k.value ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"}`}>
              <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Brand">
        <input name="brand" required maxLength={30} defaultValue={model?.brand ?? ""} placeholder="Nothing" className={inputCls} />
      </Field>
      <Field label="Model name">
        <input name="name" required maxLength={50} defaultValue={model?.name ?? startName ?? ""} placeholder="Phone (2)" className={inputCls} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Storage sizes</legend>
        <div className="flex flex-wrap gap-2">
          {CUSTOM_STORAGES.map((g) => (
            <label key={g} className={`cursor-pointer rounded-full border px-3.5 py-2 text-sm font-semibold ${sizes.includes(g) ? "border-lime/70 bg-lime/10 text-lime" : "border-line bg-card"}`}>
              <input type="checkbox" name="storages" value={g} checked={sizes.includes(g)} onChange={() => toggle(g)} className="sr-only" />
              {storageLabel(g)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="pt-2 text-sm font-semibold text-muted">Specs (optional)</div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Year">
          <input name="year" inputMode="numeric" maxLength={4} defaultValue={model?.year || ""} placeholder="2023" className={`${inputCls} num`} />
        </Field>
        <Field label="RAM (GB)">
          <input name="ramGb" inputMode="numeric" maxLength={3} defaultValue={model?.ramGb || ""} placeholder="8" className={`${inputCls} num`} />
        </Field>
      </div>
      <Field label="Screen">
        <input name="display" maxLength={40} defaultValue={model?.display ?? ""} placeholder={kind === "laptop" ? '14" IPS' : '6.7" OLED'} className={inputCls} />
      </Field>
      <Field label="Chip">
        <input name="chip" maxLength={40} defaultValue={model?.chip ?? ""} placeholder="Snapdragon 8+ Gen 1" className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Main camera (MP)">
          <input name="mainCameraMp" inputMode="numeric" maxLength={3} defaultValue={model?.mainCameraMp || ""} placeholder="50" className={`${inputCls} num`} />
        </Field>
        <Field label="Rear cameras">
          <input name="lenses" inputMode="numeric" maxLength={1} defaultValue={model?.lenses || ""} placeholder="2" className={`${inputCls} num`} />
        </Field>
      </div>
      <Field label={kind === "phone" ? "Battery (mAh)" : "Battery (Wh)"}>
        <input name="battery" inputMode="numeric" maxLength={5} defaultValue={battery} placeholder={kind === "phone" ? "4700" : "50"} className={`${inputCls} num`} />
      </Field>
      <Field label="Unlock">
        <select name="biometric" defaultValue={model?.biometric ?? "fingerprint"} className={inputCls}>
          <option value="fingerprint">Fingerprint</option>
          <option value="face">Face unlock</option>
          {kind !== "phone" && <option value="touch_id">Touch ID</option>}
        </select>
      </Field>
      {kind !== "laptop" && (
        <label className="flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm font-semibold">
          <input type="checkbox" name="fiveG" defaultChecked={model?.fiveG ?? kind === "phone"} className="size-4 accent-lime" />
          Has 5G
        </label>
      )}
      <FormMessage state={state} />
      <Submit busy={pending}>{model ? "Save changes" : next === "stock" ? "Add model and go back to stock" : "Add model and set its price"}</Submit>
    </form>
  );
}
