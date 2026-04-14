import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { ReconciliationResult } from "../types.js";

export async function writeReconciliation(
  path: string,
  result: ReconciliationResult,
): Promise<string> {
  const absolutePath = resolve(path);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  return absolutePath;
}

export function formatReconciliation(result: ReconciliationResult): string {
  const rows = result.tagCounts.map(
    ({ tag, expected, actual, variance }) =>
      `${tag.padEnd(34)}${String(expected).padStart(8)}${String(actual).padStart(8)}${String(variance).padStart(8)}`,
  );
  return [
    `Reconciliation: ${result.result}`,
    "",
    "Metric                              Expected  Actual Variance",
    `${"Migration cohort".padEnd(34)}${String(result.expectedSubscribers).padStart(8)}${String(result.actualSubscribers).padStart(8)}${String(result.subscriberVariance).padStart(8)}`,
    ...rows,
  ].join("\n");
}

