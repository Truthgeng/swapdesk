"use client";

import { Field, FormMessage, inputCls, Submit, useFormAction } from "@/components/form";
import { saveSettings } from "../../actions";

type S = { name: string; whatsapp: string; address: string; city: string; hours: string; mapUrl: string; quoteValidHours: number };

export function SettingsForm({ shop, locked = false }: { shop: S; locked?: boolean }) {
  const { state, onSubmit, pending } = useFormAction(saveSettings);
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <Field label="Shop name" hint={locked ? "The sample shop keeps its name." : undefined}>
        <input name="name" required maxLength={60} defaultValue={shop.name} readOnly={locked} className={`${inputCls} ${locked ? "opacity-60" : ""}`} />
      </Field>
      <Field label="WhatsApp number" hint="Quotes arrive here.">
        <input name="whatsapp" required inputMode="tel" defaultValue={`+${shop.whatsapp}`} className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="City">
          <input name="city" maxLength={40} defaultValue={shop.city} className={inputCls} />
        </Field>
        <Field label="Quote valid for" hint="Hours">
          <input name="quoteValidHours" inputMode="numeric" defaultValue={shop.quoteValidHours} className={`${inputCls} num`} />
        </Field>
      </div>
      <Field label="Address">
        <input name="address" maxLength={120} defaultValue={shop.address} className={inputCls} />
      </Field>
      <Field label="Opening hours">
        <input name="hours" maxLength={60} defaultValue={shop.hours} placeholder="Mon to Sat, 9am to 7pm" className={inputCls} />
      </Field>
      <Field label="Google Maps link" hint="Optional. We make one from your address if you leave it empty.">
        <input name="mapUrl" type="url" maxLength={300} defaultValue={shop.mapUrl} className={inputCls} />
      </Field>
      <Field label="New PIN" hint="Leave empty to keep your PIN.">
        <input name="newPin" type="password" inputMode="numeric" pattern="\d{4,6}" autoComplete="new-password" className={`${inputCls} num tracking-[0.4em]`} />
      </Field>
      <FormMessage state={state} />
      <Submit busy={pending}>Save shop</Submit>
    </form>
  );
}
