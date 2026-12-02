import { redirect } from "next/navigation";
import { readUnsubscribeToken } from "@/lib/crypto";
import { unsubscribe } from "@/lib/unsubscribe";
import { Postmark } from "@/components/logo";

export const metadata = { title: "Unsubscribe", robots: { index: false } };

async function confirm(form: FormData) {
  "use server";
  await unsubscribe(String(form.get("token")));
  redirect(`/u/${String(form.get("token"))}?done=1`);
}

export default async function UnsubscribePage({ params, searchParams }: PageProps<"/u/[token]">) {
  const { token } = await params;
  const { done } = await searchParams;
  const parsed = readUnsubscribeToken(token);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="airmail-edge w-full max-w-md rounded-2xl p-8 text-center shadow-lift">
        <Postmark className="mx-auto mb-5 -rotate-12 text-brand-500" size={30} />
        {!parsed ? (
          <>
            <h1 className="font-wide text-2xl font-extrabold">Link not valid</h1>
            <p className="mt-2 text-muted">This unsubscribe link is broken or incomplete. Open it again from the original email.</p>
          </>
        ) : done ? (
          <>
            <h1 className="font-wide text-2xl font-extrabold">You&apos;re unsubscribed</h1>
            <p className="mt-2 text-muted">{parsed.email} won&apos;t receive these emails anymore.</p>
          </>
        ) : (
          <>
            <h1 className="font-wide text-2xl font-extrabold">Unsubscribe?</h1>
            <p className="mt-2 text-muted">Stop emails from this sender to {parsed.email}.</p>
            <form action={confirm} className="mt-6">
              <input type="hidden" name="token" value={token} />
              <button className="rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-paper hover:bg-ink-soft">Unsubscribe</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
