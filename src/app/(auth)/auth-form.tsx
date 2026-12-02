"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Card, Field, Input, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { login, register, type AuthState } from "./actions";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action] = useActionState<AuthState, FormData>(mode === "login" ? login : register, undefined);
  const isLogin = mode === "login";
  return (
    <Card className="rise overflow-hidden">
      <div className="airmail h-1.5 origin-left transition-[scale] duration-700 ease-(--ease-out) starting:scale-x-0" aria-hidden />
      <div className="p-6 sm:p-8">
      <h1 className="font-wide text-2xl font-extrabold">{isLogin ? "Sign in" : "Create your account"}</h1>
      <p className="mt-1 text-sm text-muted">
        {isLogin ? "Use the email you registered with." : "Connect Mailgun and send your first campaign in minutes."}
      </p>
      <form action={action} className="mt-6 space-y-4">
        {state?.error && <Notice>{state.error}</Notice>}
        {!isLogin && (
          <Field label="Name">
            <Input name="name" autoComplete="name" required />
          </Field>
        )}
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" hint={isLogin ? undefined : "At least 10 characters"}>
          <Input name="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} required minLength={isLogin ? undefined : 10} />
        </Field>
        {!isLogin && (
          <Field label="Confirm password">
            <Input name="confirm" type="password" autoComplete="new-password" required minLength={10} />
          </Field>
        )}
        <SubmitButton className="w-full" pendingText={isLogin ? "Signing in…" : "Creating account…"}>
          {isLogin ? "Sign in" : "Create account"}
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link href={isLogin ? "/register" : "/login"} className="font-semibold text-brand-600 hover:underline">
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
      </div>
    </Card>
  );
}
