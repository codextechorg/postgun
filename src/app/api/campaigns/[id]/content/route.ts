import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { getOwnCampaign } from "@/lib/campaigns";

const body = z.object({
  editorMode: z.enum(["design", "html"]),
  html: z.string().max(5_000_000),
  design: z.record(z.string(), z.unknown()).nullable(),
});

// Saves the email body. A route handler (not a server action) because designs can be large.
export async function PUT(request: Request, ctx: RouteContext<"/api/campaigns/[id]/content">) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await ctx.params;
  const campaign = await getOwnCampaign(user.id, id);
  if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (campaign.status !== "draft") return NextResponse.json({ error: "Only drafts can be edited" }, { status: 409 });

  const parsed = body.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid content" }, { status: 400 });
  await db.update(schema.campaigns).set(parsed.data).where(eq(schema.campaigns.id, id));
  return NextResponse.json({ ok: true });
}
