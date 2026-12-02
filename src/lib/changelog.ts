import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Parses CHANGELOG.md (Keep a Changelog) so the /changelog page and GitHub share one source.
// Only the subset the file uses is supported: ## versions, ### groups, "- " bullets and plain paragraphs.

export type Release = {
  version: string;
  date: string | null;
  intro: string[];
  groups: { title: string; items: string[] }[];
};

export async function readChangelog(): Promise<Release[]> {
  const text = await readFile(path.join(process.cwd(), "CHANGELOG.md"), "utf8");
  const releases: Release[] = [];
  let current: Release | null = null;

  for (const raw of text.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const line = raw.trimEnd();
    const version = line.match(/^## \[?([^\]\s]+)\]?(?:\s+-\s+(\d{4}-\d{2}-\d{2}))?/);
    if (version) {
      current = { version: version[1], date: version[2] ?? null, intro: [], groups: [] };
      releases.push(current);
      continue;
    }
    if (!current || !line.trim() || /^\[[^\]]+\]:\s/.test(line)) continue;

    const group = line.match(/^### (.+)/);
    if (group) {
      current.groups.push({ title: group[1], items: [] });
      continue;
    }
    const last = current.groups.at(-1);
    const bullet = line.match(/^- (.+)/);
    if (bullet && last) last.items.push(bullet[1]);
    else if (/^\s+\S/.test(line) && last?.items.length) last.items[last.items.length - 1] += " " + line.trim();
    else if (!last) current.intro.push(line.trim());
  }
  return releases;
}
