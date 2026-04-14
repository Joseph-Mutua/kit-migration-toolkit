import { parseCsvFile } from "../../csv/parser.js";
import { loadConfig } from "../../config/load.js";
import { transformRecords } from "../../migration/analyze.js";
import { formatPreview } from "../../reporting/preview.js";

export interface PreviewOptions {
  config: string;
  limit: string;
}

export async function previewCommand(file: string, options: PreviewOptions): Promise<void> {
  const limit = Number.parseInt(options.limit, 10);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("--limit must be an integer between 1 and 100");
  }
  const config = await loadConfig(options.config);
  const sourceRecords = await parseCsvFile(file, { delimiter: config.delimiter });
  console.log(formatPreview(transformRecords(sourceRecords, config), limit));
}

