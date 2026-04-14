import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { ExecutionFailure } from "../types.js";

export async function writeFailureLog(
  reportDirectory: string,
  migrationId: string,
  failures: readonly ExecutionFailure[],
): Promise<string | null> {
  if (failures.length === 0) return null;
  const directory = resolve(reportDirectory);
  await mkdir(directory, { recursive: true });
  const safeId = migrationId.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const path = join(directory, `${safeId}-failures.ndjson`);
  await writeFile(path, `${failures.map((failure) => JSON.stringify(failure)).join("\n")}\n`, "utf8");
  return path;
}

