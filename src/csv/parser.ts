import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "csv-parse/sync";
import type { RawRow, SourceRecord } from "../types.js";

export interface CsvParseOptions {
  delimiter?: string;
}

export function parseCsvText(text: string, options: CsvParseOptions = {}): SourceRecord[] {
  const records = parse(text, {
    bom: true,
    columns: true,
    delimiter: options.delimiter ?? ",",
    skip_empty_lines: true,
    relax_column_count: false,
  }) as RawRow[];

  return records.map((raw, index) => ({ raw, rowNumber: index + 2 }));
}

export async function parseCsvFile(
  path: string,
  options: CsvParseOptions = {},
): Promise<SourceRecord[]> {
  const absolutePath = resolve(path);
  try {
    return parseCsvText(await readFile(absolutePath, "utf8"), options);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to parse CSV at ${absolutePath}: ${message}`);
  }
}

