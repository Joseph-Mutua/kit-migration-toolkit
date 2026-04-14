import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { KitClient } from "../../kit/client.js";
import { reconcileMigration } from "../../migration/reconcile.js";
import { formatReconciliation, writeReconciliation } from "../../reporting/reconciliation.js";
import type { MigrationReport } from "../../types.js";

export interface ReconcileOptions {
  reportDir: string;
  report?: string;
}

export async function reconcileCommand(
  migrationId: string,
  options: ReconcileOptions,
): Promise<void> {
  const apiKey = process.env.KIT_API_KEY?.trim();
  if (!apiKey) throw new Error("KIT_API_KEY is required for reconciliation");
  const reportPath = resolve(options.report ?? `${options.reportDir}/${migrationId}-migration.json`);
  const report = JSON.parse(await readFile(reportPath, "utf8")) as MigrationReport;
  if (report.migrationId !== migrationId) throw new Error("Report migration ID does not match command");
  const client = new KitClient({
    apiKey,
    baseUrl: process.env.KIT_BASE_URL ?? "https://api.kit.com/v4",
  });
  const result = await reconcileMigration(client, report);
  const outputPath = await writeReconciliation(
    `${options.reportDir}/${migrationId}-reconciliation.json`,
    result,
  );
  console.log(formatReconciliation(result));
  console.log(`\nEvidence: ${outputPath}`);
  if (result.result !== "PASS") process.exitCode = 2;
}

