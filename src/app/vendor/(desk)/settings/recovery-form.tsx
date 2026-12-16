"use client";

import { FormMessage, Submit, useFormAction } from "@/components/form";
import { RecoveryCode } from "@/components/recovery-code";
import { makeRecoveryCode } from "../../actions";

export function RecoveryForm({ has }: { has: boolean }) {
  const { state, onSubmit, pending } = useFormAction(makeRecoveryCode);
  if (state?.code) return <div className="mt-3"><RecoveryCode code={state.code} /></div>;
  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-3">
      <FormMessage state={state?.error ? state : undefined} />
      <Submit pending="Making…" busy={pending}>
        {has ? "Make a new code" : "Make my recovery code"}
      </Submit>
    </form>
  );
}
