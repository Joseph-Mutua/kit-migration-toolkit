import { resolve } from "node:path";
import { parseCsvFile } from "../csv/parser.js";
import { loadConfig } from "../config/load.js";
import { transformRecords } from "./analyze.js";
import type { ExecutionStats, MigrationReport, TransformResult } from "../types.js";

const emptyExecution = (): ExecutionStats => ({
  attempted: 0,
  successful: 0,
  failed: 0,
  subscribersUpserted: 0,
  tagsEnsured: 0,
  tagAssignments: 0,
  failures: [],
});

export interface PreparedMigration {
  result: TransformResult;
  report: MigrationReport;
}

export interface PrepareMigrationOptions {
  file: string;
  configFile: string;
  migrationId: string;
  now?: () => Date;
}

export function assertSafeExecuteData(result: TransformResult): void {
  const reserved = result.ready.filter((subscriber) =>
    /\.(?:test|invalid)$/.test(subscriber.email.split("@")[1] ?? ""),
  );
  if (reserved.length > 0) {
    throw new Error(
      `Execute blocked: ${reserved.length} migration-ready addresses use reserved test domains`,
    );
  }
}

export async function prepareDryRun(options: PrepareMigrationOptions): Promise<PreparedMigration> {
  const now = options.now ?? (() => new Date());
  const started = now();
  const config = await loadConfig(options.configFile);
  const source = await parseCsvFile(options.file, { delimiter: config.delimiter });
  const result = transformRecords(source, config);
  const expectedTagCounts = result.ready.reduce<Record<string, number>>((counts, subscriber) => {
    for (const tag of subscriber.tags) counts[tag] = (counts[tag] ?? 0) + 1;
    return counts;
  }, {});
  const completed = now();
  return {
    result,
    report: {
      migrationId: options.migrationId,
      mode: "dry-run",
      startedAt: started.toISOString(),
      completedAt: completed.toISOString(),
      durationMs: Math.max(0, completed.valueOf() - started.valueOf()),
      sourceFile: resolve(options.file),
      configFile: resolve(options.configFile),
      migrationTag: config.migrationTag ?? null,
      expectedTagCounts: Object.fromEntries(
        Object.entries(expectedTagCounts).sort(([left], [right]) => left.localeCompare(right)),
      ),
      analysis: result.analysis,
      execution: emptyExecution(),
    },
  };
}
