import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

function escapeCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function stringifyCsv(
  headers: readonly string[],
  rows: ReadonlyArray<Record<string, unknown>>,
): string {
  const lines = [headers.map(escapeCell).join(",")];
  for (const row of rows) {
    lines.push(headers.map((header) => escapeCell(row[header])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

export async function writeCsvFile(
  path: string,
  headers: readonly string[],
  rows: ReadonlyArray<Record<string, unknown>>,
): Promise<string> {
  const absolutePath = resolve(path);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, stringifyCsv(headers, rows), "utf8");
  return absolutePath;
}

