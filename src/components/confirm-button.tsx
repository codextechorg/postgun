"use client";
import type { ComponentProps } from "react";
import { Button } from "./ui";

// Submit button that asks before running a destructive form action.
export function ConfirmButton({ children, message, ...props }: ComponentProps<typeof Button> & { message: string }) {
  return (
    <Button
      {...props}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
