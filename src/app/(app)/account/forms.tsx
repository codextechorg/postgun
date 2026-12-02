"use client";
import { useActionState } from "react";
import { Field, Input, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { changePassword, updateEmail, updateName, type FormState } from "./actions";

function Result({ state }: { state: FormState }) {
  if (state?.error) return <Notice>{state.error}</Notice>;
  if (state?.ok) return <Notice tone="success">{state.ok}</Notice>;
  return null;
}

export function NameForm({ name }: { name: string }) {
  const [state, action] = useActionState<FormState, FormData>(updateName, undefined);
  return (
    <form action={action} className="space-y-4">
      <Result state={state} />
      <Field label="Name">
        <Input name="name" defaultValue={name} autoComplete="name" required maxLength={120} />
      </Field>
      <SubmitButton variant="secondary">Save name</SubmitButton>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action] = useActionState<FormState, FormData>(updateEmail, undefined);
  return (
    <form action={action} className="space-y-4">
      <Result state={state} />
      <Field label="Email" hint={`Currently ${email}`}>
        <Input name="email" type="email" defaultValue={email} autoComplete="email" required />
      </Field>
      <Field label="Current password" hint="Required to change your email">
        <Input name="current" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton variant="secondary">Change email</SubmitButton>
    </form>
  );
}

export function PasswordForm({ temporary = false }: { temporary?: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <Result state={state} />
      <Field label={temporary ? "Temporary password" : "Current password"}>
        <Input name="current" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" hint="At least 10 characters">
          <Input name="password" type="password" autoComplete="new-password" required minLength={10} />
        </Field>
        <Field label="Confirm new password">
          <Input name="confirm" type="password" autoComplete="new-password" required minLength={10} />
        </Field>
      </div>
      <SubmitButton variant="secondary" pendingText="Changing…">Change password</SubmitButton>
    </form>
  );
}
