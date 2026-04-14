import { parseCsvFile } from "../../csv/parser.js";
import { loadConfig } from "../../config/load.js";
import { transformRecords } from "../../migration/analyze.js";
import { formatAnalysis } from "../output.js";

export interface ValidateOptions {
  config: string;
}

export async function validateCommand(file: string, options: ValidateOptions): Promise<void> {
  const config = await loadConfig(options.config);
  const records = await parseCsvFile(file, { delimiter: config.delimiter });
  const result = transformRecords(records, config);
  console.log(formatAnalysis(result.analysis));
  if (result.rejected.length > 0) {
    console.log(`\nRejected rows are excluded. Run transform to write row-level evidence.`);
  }
}

