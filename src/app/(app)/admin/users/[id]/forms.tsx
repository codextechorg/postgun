"use client";
import { useActionState } from "react";
import { Field, Input, Notice, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { setPlan, suspendUser, unsuspendUser, type FormState } from "../../actions";

function Result({ state }: { state: FormState }) {
  if (state?.error) return <Notice>{state.error}</Notice>;
  if (state?.ok) return <Notice tone="success">{state.ok}</Notice>;
  return null;
}

export function PlanForm({ userId, plan, expires, customLimit }: { userId: string; plan: "free" | "pro"; expires: string; customLimit: string }) {
  const [state, action] = useActionState<FormState, FormData>(setPlan, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="userId" value={userId} />
      <Result state={state} />
      <Field label="Plan" hint="Pro here is a manual grant. Free hands control back to PayPal.">
        <Select name="plan" defaultValue={plan}>
          <option value="free">Free</option>
          <option value="pro">Pro (granted by admin)</option>
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Grant ends (optional)" hint="Blank means no end date">
          <Input type="date" name="expires" defaultValue={expires} />
        </Field>
        <Field label="Monthly email limit override (optional)" hint="Blank uses the plan's limit">
          <Input type="number" min={0} name="customLimit" defaultValue={customLimit} placeholder="e.g. 100000" />
        </Field>
      </div>
      <SubmitButton variant="secondary">Save plan</SubmitButton>
    </form>
  );
}

export function SuspendForm({ userId, suspended }: { userId: string; suspended: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(suspended ? unsuspendUser : suspendUser, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="userId" value={userId} />
      <Result state={state} />
      {!suspended && (
        <Field label="Reason (optional)" hint="Only admins see this. The user is logged out and their running campaigns are paused.">
          <Input name="reason" maxLength={255} placeholder="e.g. spam complaints" />
        </Field>
      )}
      <SubmitButton variant={suspended ? "secondary" : "danger"} pendingText="Working…">
        {suspended ? "Unsuspend user" : "Suspend user"}
      </SubmitButton>
    </form>
  );
}
