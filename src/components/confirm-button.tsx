"use client";
import { useId, useRef, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Button, cx } from "./ui";
import { Spinner } from "./submit-button";

/**
 * Submit button that asks before running a destructive form action.
 * The question opens in a native modal <dialog> (focus trap, Escape and backdrop
 * come free) instead of window.confirm. Confirming re-submits the parent form
 * with this button as the submitter, so its name/value and formAction still apply.
 */
export function ConfirmButton({ children, message, ...props }: ComponentProps<typeof Button> & { message: string }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // While the confirmed action runs, the trigger stays disabled so it can't be submitted twice.
  const { pending } = useFormStatus();
  const destructive = props.variant === "danger" || String(props.className ?? "").includes("stamp");
  const label = typeof children === "string" ? children : "Confirm";

  return (
    <>
      <Button
        ref={trigger}
        {...props}
        disabled={pending || props.disabled}
        aria-busy={pending || undefined}
        onClick={(e) => {
          e.preventDefault();
          dialog.current?.showModal();
        }}
      >
        {pending && <Spinner />}
        {children}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="confirm m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-rule bg-surface p-0 text-ink shadow-lift"
        // Clicking the backdrop (the dialog element itself, outside the panel) dismisses it.
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        <div className={cx("h-1", destructive ? "bg-stamp-600" : "airmail")} aria-hidden />
        <div className="p-5 sm:p-6">
          <p id={titleId} className="font-wide text-lg font-bold">
            {label}?
          </p>
          <p className="mt-2 text-sm text-muted">{message}</p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" autoFocus onClick={() => dialog.current?.close()}>
              Go back
            </Button>
            <Button
              type="button"
              className={destructive ? "bg-stamp-600 hover:bg-stamp-600 hover:brightness-110 hover:shadow-none" : undefined}
              onClick={() => {
                dialog.current?.close();
                const btn = trigger.current;
                btn?.form?.requestSubmit(btn);
              }}
            >
              {label}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
