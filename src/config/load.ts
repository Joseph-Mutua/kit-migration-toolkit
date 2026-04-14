import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { migrationConfigSchema, type MigrationConfig } from "./schema.js";

export async function loadConfig(path: string): Promise<MigrationConfig> {
  const absolutePath = resolve(path);
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(absolutePath, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to read migration config at ${absolutePath}: ${message}`);
  }

  const result = migrationConfigSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Invalid migration config at ${absolutePath}: ${result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`,
    );
  }
  return result.data;
}

