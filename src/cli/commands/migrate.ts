import { prepareDryRun } from "../../migration/migrate.js";
import { writeMigrationReport } from "../../reporting/report.js";
import { formatAnalysis } from "../output.js";

export interface MigrateOptions {
  config: string;
  dryRun?: boolean;
  execute?: boolean;
  migrationId: string;
  reportDir: string;
}

export async function migrateCommand(file: string, options: MigrateOptions): Promise<void> {
  if (options.execute) {
    throw new Error("--execute is unavailable until the Kit API execution module is configured");
  }
  if (!options.dryRun) {
    throw new Error("Choose --dry-run. Execution always requires an explicit --execute flag.");
  }

  const prepared = await prepareDryRun({
    file,
    configFile: options.config,
    migrationId: options.migrationId,
  });
  const reports = await writeMigrationReport(prepared.report, options.reportDir);
  console.log(formatAnalysis(prepared.result.analysis));
  console.log("\nNo data was imported. No Kit API request was made.");
  console.log(`JSON report: ${reports.json}`);
  console.log(`CSV report:  ${reports.csv}`);
  console.log("Run with --execute only after reviewing the reports and live-account safeguards.");
}

