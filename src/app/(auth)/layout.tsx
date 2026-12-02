import Link from "next/link";
import { Logo } from "@/components/logo";
import { MadeBy } from "@/components/made-by";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-10 rounded-md" aria-label="Postgun home">
        <Logo />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
      <MadeBy className="mt-10" />
    </div>
  );
}
