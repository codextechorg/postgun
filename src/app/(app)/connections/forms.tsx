"use client";
import { useActionState, useEffect, useRef } from "react";
import { Field, Input, Notice, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { addConnection, importSuppressions, testConnection, type FormState } from "./actions";

export function AddConnectionForm() {
  const [state, action] = useActionState<FormState, FormData>(addConnection, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      {state?.error && <Notice>{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sending domain" hint="Exactly as listed under Domains in Mailgun">
          <Input name="domain" placeholder="mg.example.com" required />
        </Field>
        <Field label="Region" hint="EU if your Mailgun account was created in the EU">
          <Select name="region" defaultValue="us">
            <option value="us">US (api.mailgun.net)</option>
            <option value="eu">EU (api.eu.mailgun.net)</option>
          </Select>
        </Field>
      </div>
      <Field label="API key" hint="Your private API key (API Security in Mailgun), or a domain sending key">
        <Input name="apiKey" type="password" autoComplete="off" placeholder="key-…" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Default sender name">
          <Input name="fromName" placeholder="Acme Events" required />
        </Field>
        <Field label="Default sender address" hint="Part before @">
          <Input name="fromLocal" placeholder="news" required />
        </Field>
        <Field label="Label (optional)">
          <Input name="label" placeholder="Main brand" />
        </Field>
      </div>
      <SubmitButton pendingText="Verifying with Mailgun…">Connect Mailgun</SubmitButton>
    </form>
  );
}

export function ConnectionActions({ id }: { id: string }) {
  const [testState, test] = useActionState<FormState, FormData>(testConnection, undefined);
  const [syncState, sync] = useActionState<FormState, FormData>(importSuppressions, undefined);
  const state = syncState ?? testState;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <form action={test}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton variant="secondary" pendingText="Testing…">Test</SubmitButton>
        </form>
        <form action={sync}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton variant="secondary" pendingText="Importing…">Import bounces &amp; unsubscribes</SubmitButton>
        </form>
      </div>
      {state?.error && <Notice>{state.error}</Notice>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
    </div>
  );
}
