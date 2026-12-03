"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Notice, Select } from "@/components/ui";

type Preview = { headers: string[]; sample: string[][]; rowCount: number; emailColumn: number };

export function Importer({ listId }: { listId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [emailColumn, setEmailColumn] = useState(0);
  const [limit, setLimit] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [over, setOver] = useState(false);

  async function post(mode: "preview" | "import", f: File) {
    const body = new FormData();
    body.set("file", f);
    body.set("mode", mode);
    body.set("emailColumn", String(emailColumn));
    body.set("limit", limit);
    const res = await fetch(`/api/lists/${listId}/import`, { method: "POST", body });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Upload failed");
    return json;
  }

  async function choose(f: File | null) {
    setFile(f);
    setPreview(null);
    setError("");
    setResult("");
    if (!f) return;
    setBusy(true);
    try {
      const p: Preview = await post("preview", f);
      setPreview(p);
      setEmailColumn(p.emailColumn);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const r = await post("import", file);
      setResult(
        `Imported ${r.imported.toLocaleString()} contacts` +
          (r.invalid ? `. ${r.invalid} rows without a valid email skipped` : "") +
          (r.duplicates ? `. ${r.duplicates} duplicates merged` : ""),
      );
      setPreview(null);
      setFile(null);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          choose(e.dataTransfer.files[0] ?? null);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center sm:px-6 sm:py-9 transition-colors focus-within:border-brand-500 ${
          over ? "border-brand-500 bg-brand-50" : "border-rule-strong bg-sunken hover:border-brand-500"
        }`}
      >
        <span className="text-sm font-semibold wrap-anywhere">{file ? file.name : "Drop a .csv or .xlsx file, or click to browse"}</span>
        <span className="mt-1 text-xs text-muted">First row must be the column headers. Existing emails are updated.</span>
        <input
          type="file"
          accept=".csv,.xlsx,.txt"
          className="sr-only"
          onChange={(e) => choose(e.target.files?.[0] ?? null)}
          // Reset so picking the same file again re-triggers onChange.
          onClick={(e) => ((e.target as HTMLInputElement).value = "")}
        />
      </label>
      {busy && !preview && <p className="text-sm text-muted">Reading file…</p>}
      {error && <Notice>{error}</Notice>}
      {result && <Notice tone="success">{result}</Notice>}

      {preview && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-rule">
            <p className="border-b border-rule bg-sunken px-3 py-2 text-xs text-muted">First rows of the file. The highlighted column is used as the email address.</p>
            <table className="w-full text-left text-xs">
              <thead>
                <tr>
                  {preview.headers.map((h, i) => (
                    <th key={i} className={`px-3 py-2 font-semibold whitespace-nowrap ${i === emailColumn ? "bg-brand-50 text-brand-700" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.sample.map((row, r) => (
                  <tr key={r} className="border-t border-rule">
                    {preview.headers.map((_, i) => (
                      <td key={i} className={`max-w-48 truncate px-3 py-2 text-muted ${i === emailColumn ? "bg-brand-50/60" : ""}`}>
                        {row[i]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email column">
              <Select value={emailColumn} onChange={(e) => setEmailColumn(Number(e.target.value))}>
                {preview.headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Only import the first N rows (optional)" hint={`${preview.rowCount.toLocaleString()} rows in file`}>
              <Input type="number" min={1} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="All rows" />
            </Field>
          </div>
          <Button onClick={runImport} disabled={busy}>
            {busy ? "Importing…" : `Import ${limit ? Math.min(Number(limit), preview.rowCount).toLocaleString() : preview.rowCount.toLocaleString()} rows`}
          </Button>
        </div>
      )}
    </div>
  );
}
