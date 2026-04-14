#!/usr/bin/env node
import { Command } from "commander";
import { config as loadEnvironment } from "dotenv";
import { previewCommand } from "./commands/preview.js";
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
