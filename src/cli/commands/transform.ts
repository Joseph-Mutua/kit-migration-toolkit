import { parseCsvFile } from "../../csv/parser.js";
import { loadConfig } from "../../config/load.js";
import { transformRecords } from "../../migration/analyze.js";
import { writeTransformOutputs } from "../../migration/outputs.js";
import { formatAnalysis } from "../output.js";

export interface TransformOptions {
  config: string;
  out: string;
}

export async function transformCommand(file: string, options: TransformOptions): Promise<void> {
  const config = await loadConfig(options.config);
  const sourceRecords = await parseCsvFile(file, { delimiter: config.delimiter });
  const result = transformRecords(sourceRecords, config);
  const paths = await writeTransformOutputs(result, options.out);
  console.log(formatAnalysis(result.analysis));
  console.log("\nOutputs written:");
  console.log(`  Ready:      ${paths.ready}`);
  console.log(`  Suppressed: ${paths.suppressed}`);
  console.log(`  Rejected:   ${paths.rejected}`);
}

