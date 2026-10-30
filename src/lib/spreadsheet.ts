import "server-only";
import Papa from "papaparse";
import ExcelJS from "exceljs";

export type Sheet = { headers: string[]; rows: string[][] };

// CSV exports from Excel are often Windows-1252 rather than UTF-8.
function decode(buf: Buffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(buf);
  }
}

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text; // hyperlink
    if ("richText" in value) return value.richText.map((r) => r.text).join("");
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue); // formula
    if ("error" in value) return "";
  }
  return String(value);
}

export async function parseSheet(buf: Buffer, filename: string): Promise<Sheet> {
  const lower = filename.toLowerCase();
  let table: string[][];

  if (lower.endsWith(".xlsx")) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) throw new Error("The workbook has no sheets");
    table = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const cells: string[] = [];
      for (let c = 1; c <= ws.columnCount; c++) cells.push(cellText(row.getCell(c).value).trim());
      table.push(cells);
    });
  } else if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    const parsed = Papa.parse<string[]>(decode(buf), { skipEmptyLines: "greedy" });
    table = parsed.data.map((r) => r.map((c) => (c ?? "").trim()));
  } else {
    throw new Error("Upload a .csv or .xlsx file");
  }

  const [headers = [], ...rows] = table;
  if (!headers.length) throw new Error("The file is empty");
  return { headers: headers.map((h, i) => h || `Column ${i + 1}`), rows };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isEmail(value: string) {
  return EMAIL.test(value);
}
