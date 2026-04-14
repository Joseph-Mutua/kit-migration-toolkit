import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertCheckpointIdentity,
  CheckpointTracker,
  fileFingerprint,
  loadCheckpoint,
} from "../src/migration/checkpoint.js";

describe("migration checkpoints", () => {
  it("advances only across contiguous completed indexes", async () => {
    const directory = await mkdtemp(join(tmpdir(), "kit-migrate-state-"));
    const statePath = join(directory, "state.json");
    const identity = { migrationId: "test", sourceFingerprint: "source", configFingerprint: "config" };
    const tracker = new CheckpointTracker(
      statePath,
      identity,
      0,
      () => new Date("2026-08-14T00:00:00Z"),
    );
    await tracker.initialize();
    await tracker.record(1, { successful: 1, failed: 0 });
    expect((await loadCheckpoint(statePath)).nextIndex).toBe(0);
    await tracker.record(0, { successful: 2, failed: 0 });
    expect((await loadCheckpoint(statePath)).nextIndex).toBe(2);
    await tracker.markComplete({ successful: 2, failed: 0 });
    expect(await loadCheckpoint(statePath)).toMatchObject({ complete: true, nextIndex: 2 });
  });

  it("rejects resume if source/config identity changed", () => {
    expect(() =>
      assertCheckpointIdentity(
        {
          version: 1, migrationId: "id", sourceFingerprint: "old", configFingerprint: "config",
          nextIndex: 1, successful: 1, failed: 0, complete: false, updatedAt: "2026-08-14T00:00:00Z",
        },
        { migrationId: "id", sourceFingerprint: "new", configFingerprint: "config" },
      ),
    ).toThrow("Source file changed");
  });

  it("creates stable SHA-256 fingerprints", async () => {
    const directory = await mkdtemp(join(tmpdir(), "kit-migrate-hash-"));
    const path = join(directory, "input.csv");
    await writeFile(path, "same", "utf8");
    expect(await fileFingerprint(path)).toHaveLength(64);
    expect(await fileFingerprint(path)).toBe(await fileFingerprint(path));
  });
});

