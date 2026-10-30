import path from "node:path";
import fs from "node:fs/promises";

export function storageRoot() {
  // Runtime-configured location, not a bundled asset: keep it out of output tracing.
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./storage");
}

export function campaignDir(campaignId: string, kind: "shared" | "bundle") {
  return path.join(storageRoot(), "campaigns", campaignId, kind);
}

// Keeps uploaded names inside their folder.
export function safeName(name: string) {
  const base = path.basename(name.replace(/\\/g, "/")).replace(/[\x00-\x1f]/g, "").trim();
  if (!base || base === "." || base === "..") throw new Error("Invalid file name");
  return base;
}

export async function writeCampaignFile(campaignId: string, kind: "shared" | "bundle", name: string, data: Uint8Array) {
  const dir = campaignDir(campaignId, kind);
  await fs.mkdir(dir, { recursive: true });
  const filename = safeName(name);
  await fs.writeFile(path.join(dir, filename), data);
  return filename;
}

export async function removeCampaignFile(campaignId: string, kind: "shared" | "bundle", name: string) {
  await fs.rm(path.join(campaignDir(campaignId, kind), safeName(name)), { force: true });
}

export async function removeCampaignStorage(campaignId: string) {
  await fs.rm(path.join(storageRoot(), "campaigns", campaignId), { recursive: true, force: true });
}
