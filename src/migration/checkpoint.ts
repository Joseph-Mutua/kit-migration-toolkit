import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { ExecutionStats } from "../types.js";

export interface MigrationState {
  version: 1;
  migrationId: string;
  sourceFingerprint: string;
  configFingerprint: string;
  nextIndex: number;
  successful: number;
  failed: number;
  complete: boolean;
  updatedAt: string;
}

export async function fileFingerprint(path: string): Promise<string> {
  return createHash("sha256").update(await readFile(resolve(path))).digest("hex");
}

async function atomicWrite(path: string, state: MigrationState): Promise<void> {
  const absolutePath = resolve(path);
  await mkdir(dirname(absolutePath), { recursive: true });
  const temporaryPath = `${absolutePath}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  await rename(temporaryPath, absolutePath);
}

export async function loadCheckpoint(path: string): Promise<MigrationState> {
  const parsed = JSON.parse(await readFile(resolve(path), "utf8")) as MigrationState;
  if (parsed.version !== 1 || !Number.isInteger(parsed.nextIndex) || parsed.nextIndex < 0) {
    throw new Error(`Invalid migration checkpoint: ${resolve(path)}`);
  }
  return parsed;
}

export interface CheckpointIdentity {
  migrationId: string;
  sourceFingerprint: string;
  configFingerprint: string;
}

export function assertCheckpointIdentity(
  state: MigrationState,
  identity: CheckpointIdentity,
): void {
  if (state.migrationId !== identity.migrationId) throw new Error("Checkpoint migration ID does not match");
  if (state.sourceFingerprint !== identity.sourceFingerprint) throw new Error("Source file changed since checkpoint");
  if (state.configFingerprint !== identity.configFingerprint) throw new Error("Config file changed since checkpoint");
}

export class CheckpointTracker {
  private nextIndex: number;
  private readonly completedOutOfOrder = new Set<number>();
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly path: string,
    private readonly identity: CheckpointIdentity,
    startIndex = 0,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.nextIndex = startIndex;
  }

  async initialize(): Promise<void> {
    await this.write({ successful: 0, failed: 0 }, false);
  }

  async record(index: number, stats: Pick<ExecutionStats, "successful" | "failed">): Promise<void> {
    this.completedOutOfOrder.add(index);
    while (this.completedOutOfOrder.delete(this.nextIndex)) this.nextIndex += 1;
    this.writeQueue = this.writeQueue.then(() => this.write(stats, false));
    await this.writeQueue;
  }

  async markComplete(stats: Pick<ExecutionStats, "successful" | "failed">): Promise<void> {
    await this.writeQueue;
    await this.write(stats, true);
  }

  private async write(
    stats: Pick<ExecutionStats, "successful" | "failed">,
    complete: boolean,
  ): Promise<void> {
    await atomicWrite(this.path, {
      version: 1,
      ...this.identity,
      nextIndex: this.nextIndex,
      successful: stats.successful,
      failed: stats.failed,
      complete,
      updatedAt: this.now().toISOString(),
    });
  }
}

