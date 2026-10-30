import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { unzipSync } from "fflate";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { getOwnCampaign } from "@/lib/campaigns";
import { removeCampaignFile, writeCampaignFile } from "@/lib/storage";

const MAX_UPLOAD = 200 * 1024 * 1024;
const MAX_SHARED = 20 * 1024 * 1024;

async function authorize(ctx: RouteContext<"/api/campaigns/[id]/files">) {
  const user = await getUser();
  if (!user) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  const { id } = await ctx.params;
  const campaign = await getOwnCampaign(user.id, id);
  if (!campaign) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  if (campaign.status !== "draft") return { error: NextResponse.json({ error: "Only drafts can be edited" }, { status: 409 }) };
  return { campaign };
}

async function record(campaignId: string, kind: "shared" | "bundle", filename: string, size: number) {
  await db
    .insert(schema.campaignFiles)
    .values({ campaignId, kind, filename, size })
    .onDuplicateKeyUpdate({ set: { size } });
}

/**
 * POST multipart: kind=shared|bundle, files[].
 * Bundle uploads may be ZIP archives; they are extracted flat (folders ignored).
 */
export async function POST(request: Request, ctx: RouteContext<"/api/campaigns/[id]/files">) {
  const auth = await authorize(ctx);
  if (auth.error) return auth.error;
  const { campaign } = auth;

  const form = await request.formData();
  const kind = form.get("kind") === "bundle" ? "bundle" : "shared";
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return NextResponse.json({ error: "Choose at least one file" }, { status: 400 });
  if (files.reduce((a, f) => a + f.size, 0) > MAX_UPLOAD) {
    return NextResponse.json({ error: "Upload is larger than 200MB" }, { status: 400 });
  }

  let saved = 0;
  try {
    for (const file of files) {
      const data = new Uint8Array(await file.arrayBuffer());
      if (kind === "bundle" && file.name.toLowerCase().endsWith(".zip")) {
        const entries = unzipSync(data, {
          filter: (f) => !f.name.endsWith("/") && !f.name.includes("__MACOSX") && !/(^|\/)\./.test(f.name),
        });
        for (const [name, content] of Object.entries(entries)) {
          const filename = await writeCampaignFile(campaign.id, kind, name, content);
          await record(campaign.id, kind, filename, content.length);
          saved++;
        }
      } else {
        if (kind === "shared" && file.size > MAX_SHARED) {
          return NextResponse.json({ error: `${file.name} is too large for an email attachment` }, { status: 400 });
        }
        const filename = await writeCampaignFile(campaign.id, kind, file.name, data);
        await record(campaign.id, kind, filename, data.length);
        saved++;
      }
    }
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
  return NextResponse.json({ saved });
}

// DELETE ?fileId=… or ?kind=bundle to clear the whole bundle.
export async function DELETE(request: Request, ctx: RouteContext<"/api/campaigns/[id]/files">) {
  const auth = await authorize(ctx);
  if (auth.error) return auth.error;
  const { campaign } = auth;
  const url = new URL(request.url);
  const fileId = url.searchParams.get("fileId");
  const kind = url.searchParams.get("kind");

  const where = fileId
    ? and(eq(schema.campaignFiles.campaignId, campaign.id), eq(schema.campaignFiles.id, fileId))
    : kind === "bundle" || kind === "shared"
      ? and(eq(schema.campaignFiles.campaignId, campaign.id), eq(schema.campaignFiles.kind, kind))
      : null;
  if (!where) return NextResponse.json({ error: "Nothing to delete" }, { status: 400 });

  const files = await db.select().from(schema.campaignFiles).where(where);
  for (const f of files) await removeCampaignFile(campaign.id, f.kind, f.filename);
  await db.delete(schema.campaignFiles).where(where);
  return NextResponse.json({ deleted: files.length });
}
