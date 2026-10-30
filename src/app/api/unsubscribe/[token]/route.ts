import { NextResponse } from "next/server";
import { unsubscribe } from "@/lib/unsubscribe";

// RFC 8058 one-click unsubscribe: mail clients POST here without user interaction.
export async function POST(_: Request, ctx: RouteContext<"/api/unsubscribe/[token]">) {
  const { token } = await ctx.params;
  const email = await unsubscribe(token);
  return email ? new NextResponse(null, { status: 200 }) : NextResponse.json({ error: "Invalid token" }, { status: 400 });
}

// Some clients open the header link in a browser instead; show the confirmation page.
export async function GET(request: Request, ctx: RouteContext<"/api/unsubscribe/[token]">) {
  const { token } = await ctx.params;
  return NextResponse.redirect(new URL(`/u/${token}`, request.url));
}
