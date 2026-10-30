import { redirect } from "next/navigation";
import { readUnsubscribeToken } from "@/lib/crypto";
import { unsubscribe } from "@/lib/unsubscribe";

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
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        {!parsed ? (
          <>
            <h1 className="text-lg font-semibold">Link not valid</h1>
            <p className="mt-2 text-sm text-stone-500">This unsubscribe link is broken or incomplete.</p>
          </>
        ) : done ? (
          <>
            <h1 className="text-lg font-semibold">You&apos;re unsubscribed</h1>
            <p className="mt-2 text-sm text-stone-500">{parsed.email} won&apos;t receive these emails anymore.</p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-semibold">Unsubscribe?</h1>
            <p className="mt-2 text-sm text-stone-500">Stop emails from this sender to {parsed.email}.</p>
            <form action={confirm} className="mt-6">
              <input type="hidden" name="token" value={token} />
              <button className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white">Unsubscribe</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
