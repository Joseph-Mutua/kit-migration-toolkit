import { describe, expect, it } from "vitest";
import { prepareDryRun } from "../src/migration/migrate.js";

describe("dry-run migration", () => {
  it("produces expected analysis with zero external execution", async () => {
    const times = [new Date("2026-08-14T00:00:00Z"), new Date("2026-08-14T00:00:01Z")];
    const prepared = await prepareDryRun({
      file: "fixtures/legacy-subscribers.csv",
      configFile: "config/mailchimp.json",
      migrationId: "fixture-dry-run",
      now: () => times.shift() ?? new Date("2026-08-14T00:00:01Z"),
    });
    expect(prepared.result.analysis).toMatchObject({
      sourceRows: 25,
      readyForMigration: 15,
      suppressed: 6,
      invalidRows: 2,
      duplicateRows: 2,
    });
    expect(prepared.report).toMatchObject({
      mode: "dry-run",
      durationMs: 1000,
      execution: { attempted: 0, successful: 0, failed: 0 },
    });
  });
});

