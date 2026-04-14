#!/usr/bin/env node
import { Command } from "commander";
import { config as loadEnvironment } from "dotenv";
import { migrateCommand } from "./commands/migrate.js";
import { previewCommand } from "./commands/preview.js";
import { reconcileCommand } from "./commands/reconcile.js";
import { transformCommand } from "./commands/transform.js";
import { validateCommand } from "./commands/validate.js";

loadEnvironment({ quiet: true });

export function createProgram(): Command {
  const program = new Command();
  program
    .name("kit-migrate")
    .description("Validate, transform, migrate, and reconcile ESP subscriber exports")
    .version("1.0.0")
    .showHelpAfterError();

  program
    .command("validate")
    .description("Analyze a CSV without writing output or calling Kit")
    .argument("<file>", "source CSV file")
    .requiredOption("-c, --config <file>", "mapping configuration JSON")
    .action(validateCommand);

  program
    .command("transform")
    .description("Write Kit-ready, suppression, and rejection CSV files")
    .argument("<file>", "source CSV file")
    .requiredOption("-c, --config <file>", "mapping configuration JSON")
    .option("-o, --out <directory>", "output directory", "reports/transform")
    .action(transformCommand);

  program
    .command("preview")
    .description("Display a masked, read-only migration preview")
    .argument("<file>", "source CSV file")
    .requiredOption("-c, --config <file>", "mapping configuration JSON")
    .option("-l, --limit <count>", "sample records to display", "5")
    .action(previewCommand);

  program
    .command("migrate")
    .description("Analyze or execute a migration; execution must be explicit")
    .argument("<file>", "source CSV file")
    .requiredOption("-c, --config <file>", "mapping configuration JSON")
    .option("--dry-run", "analyze and report without calling Kit")
    .option("--execute", "perform authorized Kit API writes")
    .option("--migration-id <id>", "stable migration/checkpoint identifier", "creatorops-demo")
    .option("--report-dir <directory>", "report output directory", "reports")
    .option("--state-file <file>", "checkpoint file (defaults to state/<migration-id>.json)")
    .option("--batch-size <count>", "records per checkpointed batch", "50")
    .option("--concurrency <count>", "maximum concurrent subscriber records", "2")
    .option("--resume", "resume from a matching checkpoint")
    .action(migrateCommand);

  program
    .command("reconcile")
    .description("Compare an executed migration report with the tagged Kit cohort")
    .argument("<migration-id>", "migration/report identifier")
    .option("--report-dir <directory>", "report directory", "reports")
    .option("--report <file>", "explicit migration JSON report")
    .action(reconcileCommand);

  return program;
}

export async function main(argv = process.argv): Promise<void> {
  try {
    await createProgram().parseAsync(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`kit-migrate: ${message}`);
    process.exitCode = 1;
  }
}

await main();
