"use client";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import type { EditorRef } from "react-email-editor";
import { Button, Notice, Segmented, Tag, cx, segment } from "@/components/ui";

// Both editors touch `window`, so load them only in the browser.
const EmailEditor = dynamic(() => import("react-email-editor").then((m) => m.EmailEditor), {
  ssr: false,
  loading: () => <EditorLoading />,
});
const MonacoEditor = dynamic(() => import("@monaco-editor/react").then((m) => m.Editor), {
  ssr: false,
  loading: () => <EditorLoading />,
});

// Monaco follows the app theme; the email itself always previews on white.
const darkQuery = "(prefers-color-scheme: dark)";
function usePrefersDark() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(darkQuery);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(darkQuery).matches,
    () => false,
  );
}

function EditorLoading() {
  return <div className="flex h-full items-center justify-center text-sm text-muted">Loading editor…</div>;
}

const STARTER_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
    <p>Dear {{name}},</p>
    <p>Write your message here.</p>
    <p>Best regards,<br />The team</p>
  </body>
</html>`;

type Props = {
  campaignId: string;
  initialMode: "design" | "html";
  initialHtml: string;
  initialDesign: object | null;
  tags: { key: string; label: string }[];
  sample: Record<string, string>;
  readOnly: boolean;
};

function fillSample(html: string, sample: Record<string, string>) {
  return html.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k: string) => sample[k] ?? `{{${k}}}`);
}

export function ContentEditor({ campaignId, initialMode, initialHtml, initialDesign, tags, sample, readOnly }: Props) {
  const [mode, setMode] = useState(initialMode);
  const [html, setHtml] = useState(initialHtml || (initialMode === "html" ? STARTER_HTML : ""));
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const editorRef = useRef<EditorRef>(null);
  const dark = usePrefersDark();

  const mergeTags = useMemo(
    () =>
      Object.fromEntries(
        tags.map((t) => [t.key, { name: t.label, value: `{{${t.key}}}`, sample: sample[t.key] || t.label }]),
      ),
    [tags, sample],
  );

  const save = useCallback(
    async (payload: { editorMode: "design" | "html"; html: string; design: object | null }) => {
      setSaving(true);
      setStatus(null);
      try {
        const res = await fetch(`/api/campaigns/${campaignId}/content`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Save failed");
        setStatus({ tone: "success", text: "Saved" });
        setDirty(false);
      } catch (e) {
        setStatus({ tone: "error", text: (e as Error).message });
      } finally {
        setSaving(false);
      }
    },
    [campaignId],
  );

  const exportDesign = () =>
    new Promise<{ html: string; design: object }>((resolve, reject) => {
      const editor = editorRef.current?.editor;
      if (!editor) return reject(new Error("Editor is still loading"));
      editor.exportHtml((data) => resolve({ html: data.html, design: data.design as object }));
    });

  async function onSave() {
    if (mode === "html") return save({ editorMode: "html", html, design: null });
    try {
      const out = await exportDesign();
      await save({ editorMode: "design", html: out.html, design: out.design });
    } catch (e) {
      setStatus({ tone: "error", text: (e as Error).message });
    }
  }

  async function switchToHtml() {
    if (!confirm("Switch to HTML? The drag-and-drop design is converted to code and can't be edited visually afterwards.")) return;
    try {
      const out = await exportDesign();
      setHtml(out.html);
      setMode("html");
      await save({ editorMode: "html", html: out.html, design: null });
    } catch (e) {
      setStatus({ tone: "error", text: (e as Error).message });
    }
  }

  async function switchToDesign() {
    if (!confirm("Start a new drag-and-drop design? Your HTML is kept only if you switch back before saving.")) return;
    setMode("design");
    setDirty(true);
  }

  if (readOnly) {
    return (
      <div className="overflow-hidden rounded-2xl border border-rule bg-canvas shadow-panel">
        <iframe title="Email preview" srcDoc={fillSample(initialHtml, sample)} className="h-[70vh] w-full" sandbox="" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented role="group" aria-label="Editor type">
          {(["design", "html"] as const).map((m) => (
            <button
              key={m}
              onClick={() => (m === mode ? null : m === "html" ? switchToHtml() : switchToDesign())}
              aria-pressed={m === mode}
              className={segment(m === mode)}
            >
              {m === "design" ? "Drag & drop" : "HTML code"}
            </button>
          ))}
        </Segmented>
        <div className="flex flex-wrap items-center gap-3">
          {status && (
            <span role="status" className={cx("text-sm font-semibold", status.tone === "error" ? "text-stamp-700" : "text-ok-700")}>
              {status.text}
            </span>
          )}
          {dirty && !status && <span className="text-sm text-muted">Unsaved changes</span>}
          <Button onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : "Save content"}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        Merge tags:
        {tags.map((t) => (
          <Tag key={t.key}>{`{{${t.key}}}`}</Tag>
        ))}
      </div>

      {mode === "design" && (
        <p className="rounded-lg border border-rule bg-sunken px-3.5 py-2.5 text-sm text-muted sm:hidden">
          The drag-and-drop editor works best on a larger screen. On a phone, HTML code is easier to edit.
        </p>
      )}
      {mode === "design" ? (
        <div className="h-[75vh] overflow-hidden rounded-2xl border border-rule bg-canvas shadow-panel">
          <EmailEditor
            ref={editorRef}
            minHeight="75vh"
            options={{ mergeTags, displayMode: "email" }}
            onReady={(editor) => {
              if (initialMode === "design" && initialDesign) {
                editor.loadDesign(initialDesign as Parameters<typeof editor.loadDesign>[0]);
              }
              editor.addEventListener("design:updated", () => setDirty(true));
            }}
          />
        </div>
      ) : (
        <div className="grid gap-3 lg:h-[75vh] lg:grid-cols-2">
          <div className="h-[60vh] overflow-hidden rounded-2xl lg:h-auto border border-rule bg-surface shadow-panel">
            <MonacoEditor
              theme={dark ? "vs-dark" : "light"}
              language="html"
              value={html}
              onChange={(v) => {
                setHtml(v ?? "");
                setDirty(true);
              }}
              options={{ minimap: { enabled: false }, wordWrap: "on", fontSize: 13, tabSize: 2 }}
            />
          </div>
          <div className="flex h-[60vh] flex-col overflow-hidden rounded-2xl border border-rule bg-canvas shadow-panel lg:h-auto">
            <div className="border-b border-rule bg-surface px-3 py-2 text-xs font-semibold text-muted">Preview with first contact&apos;s data</div>
            <iframe title="Email preview" srcDoc={fillSample(html, sample)} className="min-h-0 w-full flex-1" sandbox="" />
          </div>
        </div>
      )}
      {mode === "design" && (
        <Notice tone="info">
          Insert merge tags from the editor&apos;s text toolbar. An unsubscribe link is added at the bottom automatically if
          you don&apos;t place <code>{"{{unsubscribe_url}}"}</code> yourself.
        </Notice>
      )}
    </div>
  );
}
