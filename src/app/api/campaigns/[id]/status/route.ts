import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getOwnCampaign } from "@/lib/campaigns";

// Polled by the progress view while a campaign is sending.
export async function GET(_: Request, ctx: RouteContext<"/api/campaigns/[id]/status">) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await ctx.params;
  const c = await getOwnCampaign(user.id, id);
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    status: c.status,
    total: c.total,
    sent: c.sent,
    failed: c.failed,
    skipped: c.skipped,
    lastError: c.lastError,
  });
}
