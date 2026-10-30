// Merge tags look like {{ first_name }}. Keys are slugs created at import time.

const TAG = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export const UNSUBSCRIBE_TAG = "unsubscribe_url";


export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function tagsIn(template: string) {
  return [...new Set([...template.matchAll(TAG)].map((m) => m[1]))];
}

export function render(template: string, data: Record<string, string>, opts: { html: boolean }) {
  return template.replace(TAG, (_, key: string) => {
    const value = data[key] ?? "";
    // The unsubscribe URL is ours and already safe; everything else is user data.
    return opts.html && key !== UNSUBSCRIBE_TAG ? escapeHtml(value) : value;
  });
}

// Rewrites {{key}} to Mailgun's %recipient.<prefix>key% for batch sending.
export function toMailgunTemplate(template: string, prefix: string) {
  return template.replace(TAG, (_, key: string) => `%recipient.${prefix}${key}%`);
}

export function slugify(label: string) {
  const slug = label
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return slug || "column";
}

// Adds an unsubscribe footer when the template doesn't already link to it.
export function ensureUnsubscribe(html: string) {
  if (tagsIn(html).includes(UNSUBSCRIBE_TAG)) return html;
  const footer =
    `<div style="margin:24px auto 0;padding:12px;text-align:center;font:12px Arial,sans-serif;color:#888">` +
    `Don't want these emails? <a href="{{${UNSUBSCRIBE_TAG}}}" style="color:#888">Unsubscribe</a></div>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${footer}</body>`) : html + footer;
}

// Turns a pattern into a safe single filename (no directories).
export function renderFilename(pattern: string, data: Record<string, string>) {
  return render(pattern, data, { html: false })
    .replace(/[/\\]/g, "_")
    .replace(/^\.+/, "")
    .trim();
}
