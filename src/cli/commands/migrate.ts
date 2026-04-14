import { resolve } from "node:path";
import { KitClient } from "../../kit/client.js";
import {
  assertCheckpointIdentity,
  CheckpointTracker,
  fileFingerprint,
  loadCheckpoint,
} from "../../migration/checkpoint.js";
import { executeMigration } from "../../migration/execute.js";
import { assertSafeExecuteData, prepareDryRun } from "../../migration/migrate.js";
import { writeFailureLog } from "../../reporting/failures.js";
import { writeMigrationReport } from "../../reporting/report.js";
import { formatAnalysis } from "../output.js";

export interface MigrateOptions {
  config: string;
  dryRun?: boolean;
  execute?: boolean;
  migrationId: string;
  reportDir: string;
  stateFile?: string;
  batchSize: string;
  concurrency: string;
  resume?: boolean;
}

export async function migrateCommand(file: string, options: MigrateOptions): Promise<void> {
  if (options.execute === options.dryRun) {
    throw new Error("Choose exactly one mode: --dry-run or --execute");
  }

  const prepared = await prepareDryRun({
    file,
    configFile: options.config,
    migrationId: options.migrationId,
  });
  if (options.dryRun) {
    const reports = await writeMigrationReport(prepared.report, options.reportDir);
    console.log(formatAnalysis(prepared.result.analysis));
    console.log("\nNo data was imported. No Kit API request was made.");
    console.log(`JSON report: ${reports.json}`);
    console.log(`CSV report:  ${reports.csv}`);
    console.log("Run with --execute only after reviewing the reports and live-account safeguards.");
    return;
  }

  assertSafeExecuteData(prepared.result);
  const apiKey = process.env.KIT_API_KEY?.trim();
  if (!apiKey) throw new Error("KIT_API_KEY is required for --execute");
  const batchSize = Number.parseInt(options.batchSize, 10);
  const concurrency = Number.parseInt(options.concurrency, 10);
  const statePath = resolve(options.stateFile ?? `state/${options.migrationId}.json`);
  const identity = {
    migrationId: options.migrationId,
    sourceFingerprint: await fileFingerprint(file),
    configFingerprint: await fileFingerprint(options.config),
  };
  let startIndex = 0;
  let previousSuccessful = 0;
  let previousFailed = 0;
  if (options.resume) {
    const existing = await loadCheckpoint(statePath);
    assertCheckpointIdentity(existing, identity);
    startIndex = existing.nextIndex;
    previousSuccessful = existing.successful;
    previousFailed = existing.failed;
  }
  const tracker = new CheckpointTracker(statePath, identity, startIndex);
  if (!options.resume) await tracker.initialize();
  const startedAt = new Date();
  const client = new KitClient({
    apiKey,
    baseUrl: process.env.KIT_BASE_URL ?? "https://api.kit.com/v4",
  });
  const execution = await executeMigration(
    client,
    prepared.result.ready,
    prepared.result.analysis.customFields,
    {
      batchSize,
      concurrency,
      startIndex,
      onRecordComplete: (index, current) =>
        tracker.record(index, {
          successful: previousSuccessful + current.successful,
          failed: previousFailed + current.failed,
        }),
    },
  );
  execution.attempted += startIndex;
  execution.successful += previousSuccessful;
  execution.failed += previousFailed;
  await tracker.markComplete(execution);
  const completedAt = new Date();
  const report = {
    ...prepared.report,
    mode: "execute" as const,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    durationMs: completedAt.valueOf() - startedAt.valueOf(),
    execution,
  };
  const reports = await writeMigrationReport(report, options.reportDir);
  const failureLog = await writeFailureLog(options.reportDir, options.migrationId, execution.failures);
  console.log(formatAnalysis(prepared.result.analysis));
  console.log(`\nExecution complete: ${execution.successful} successful; ${execution.failed} failed.`);
  console.log(`JSON report: ${reports.json}`);
  console.log(`CSV report:  ${reports.csv}`);
  console.log(`Checkpoint:  ${statePath}`);
  if (failureLog) console.log(`Failure log: ${failureLog}`);
}
