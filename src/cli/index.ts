#!/usr/bin/env node
import { Command } from "commander";
import { config as loadEnvironment } from "dotenv";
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

