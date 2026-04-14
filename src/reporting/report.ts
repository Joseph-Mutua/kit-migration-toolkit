import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { writeCsvFile } from "../csv/writer.js";
import type { MigrationReport } from "../types.js";

function safeId(value: string): string {
  const safe = value.trim().replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!safe) throw new Error("Migration ID must contain at least one safe character");
  return safe;
}

export async function writeMigrationReport(
  report: MigrationReport,
  reportDirectory: string,
): Promise<{ json: string; csv: string }> {
  const directory = resolve(reportDirectory);
  await mkdir(directory, { recursive: true });
  const baseName = `${safeId(report.migrationId)}-migration`;
  const jsonPath = join(directory, `${baseName}.json`);
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  const metrics: Array<[string, string | number]> = [
    ["migration_id", report.migrationId],
    ["mode", report.mode],
    ["source_rows", report.analysis.sourceRows],
    ["structurally_valid_rows", report.analysis.structurallyValidRows],
    ["duplicate_rows", report.analysis.duplicateRows],
    ["invalid_rows", report.analysis.invalidRows],
    ["ready_for_migration", report.analysis.readyForMigration],
    ["suppressed", report.analysis.suppressed],
    ["successful_api_records", report.execution.successful],
    ["failed_api_records", report.execution.failed],
    ["tags_ensured", report.execution.tagsEnsured],
    ["tag_assignments", report.execution.tagAssignments],
    ["duration_ms", report.durationMs],
  ];
  const csvPath = await writeCsvFile(
    join(directory, `${baseName}.csv`),
    ["metric", "value"],
    metrics.map(([metric, value]) => ({ metric, value })),
  );
  return { json: jsonPath, csv: csvPath };
}

