"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { PhoneArt } from "@/components/phone-art";
import { groupOf, groupsFor, modelsFor, storageLabel, type PhoneModel } from "@/lib/phones";
import { shrinkPhoto } from "@/lib/shrink";
import { GRADE_LABELS, type Grade, type StockItem } from "@/lib/types";
import { saveStock } from "../../actions";

export function StockForm({ item, custom, startModel }: { item?: StockItem; custom?: PhoneModel[]; startModel?: string }) {
  const all = modelsFor(custom);
  const groups = groupsFor(all);
  const { state, onSubmit, pending } = useFormAction(saveStock);
  const [modelId, setModelId] = useState(item?.modelId ?? startModel ?? "");
  const [grade, setGrade] = useState<Grade>(item?.grade ?? "uk_used");
  const [colour, setColour] = useState(item?.colour ?? "");
  const [photoUrl, setPhotoUrl] = useState(item?.photoUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const model = all.find((p) => p.id === modelId);

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError("");
    setUploading(true);
    try {
      const blob = await shrinkPhoto(file, 1600);
      const res = await fetch("/api/stock-photos", { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error || "Upload failed");
      setPhotoUrl(body.url);
    } catch (e) {
      setPhotoError(e instanceof Error && e.message !== "photo" ? `${e.message}. Try again.` : "That photo couldn't be read. Try another.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      <input type="hidden" name="photoUrl" value={photoUrl} />
      <div className="relative grid h-52 place-items-center overflow-hidden rounded-3xl bg-card">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt="Your photo of this item" className="absolute inset-0 h-full w-full object-cover" />
        ) : model ? (
          <PhoneArt modelId={model.id} colour={colour} className="h-32 drop-shadow-md" decorative />
        ) : (
          <span className="text-sm text-muted">Pick a phone, iPad or MacBook</span>
        )}
        {uploading && <span className="absolute inset-0 grid place-items-center bg-night/70 text-sm font-semibold">Uploading photo…</span>}
      </div>
      <div className="-mt-1 flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-full border border-line bg-card px-3.5 py-2 text-sm font-semibold">
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => pickPhoto(e.target.files?.[0])} />
          {photoUrl ? "Change photo" : "Add your own photo"}
        </label>
        {photoUrl && (
          <button type="button" onClick={() => setPhotoUrl("")} className="rounded-full px-3 py-2 text-sm font-semibold text-muted">
            Remove photo
          </button>
        )}
        <span className="w-full text-xs text-muted">{photoError ? <span className="text-warn">{photoError}</span> : "A real photo of this exact gadget helps customers trust the listing. Without one, the shop shows a drawing of the model."}</span>
      </div>
      <Field label="Model">
        <select name="modelId" required value={modelId} onChange={(e) => setModelId(e.target.value)} className={inputCls}>
          <option value="">Choose…</option>
          {groups.map((b) => (
            <optgroup key={b} label={b}>
              {all.filter((p) => groupOf(p) === b).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <Link href="/vendor/models/new?from=stock" className="mt-1.5 inline-block text-xs font-semibold text-lime">
          Not on the list? Add your own model
        </Link>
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
      <Submit busy={pending || uploading}>{item ? "Save changes" : "Add to stock"}</Submit>
    </form>
  );
}
