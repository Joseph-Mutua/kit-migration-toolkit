import { describe, expect, it, vi } from "vitest";
import { KitClient } from "../src/kit/client.js";
import { reconcileMigration } from "../src/migration/reconcile.js";
import type { MigrationReport } from "../src/types.js";

const report: MigrationReport = {
  migrationId: "test", mode: "execute", startedAt: "2026-08-14T00:00:00Z",
  completedAt: "2026-08-14T00:00:01Z", durationMs: 1000, sourceFile: "source.csv",
  configFile: "config.json", migrationTag: "migration-test",
  expectedTagCounts: { "migration-test": 2, "source-ai-guide": 1 },
  analysis: {
    sourceRows: 2, structurallyValidRows: 2, invalidRows: 0, duplicateRows: 0,
    uniqueValidRecords: 2, readyForMigration: 2, suppressed: 0, unsubscribed: 0,
    bouncedOrCleaned: 0, complained: 0, tagsDiscovered: ["source-ai-guide"], customFields: [],
  },
  execution: {
    attempted: 2, successful: 2, failed: 0, subscribersUpserted: 2, tagsEnsured: 2,
    tagAssignments: 3, failures: [],
  },
};

describe("reconciliation", () => {
  it("intersects tag membership with the migration cohort", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        tags: [{ id: 10, name: "migration-test" }, { id: 11, name: "source-ai-guide" }],
        pagination: { has_next_page: false, end_cursor: null },
      })
      .mockResolvedValueOnce({
        subscribers: [{ id: 1, email_address: "a@example.com" }, { id: 2, email_address: "b@example.com" }],
        pagination: { has_next_page: false, end_cursor: null },
      })
      .mockResolvedValueOnce({
        subscribers: [{ id: 1, email_address: "a@example.com" }, { id: 99, email_address: "other@example.com" }],
        pagination: { has_next_page: false, end_cursor: null },
      });
    const client = new KitClient({ apiKey: "test", fetchImplementation: vi.fn() });
    client.request = request;
    await expect(
      reconcileMigration(client, report, () => new Date("2026-08-14T01:00:00Z")),
    ).resolves.toMatchObject({ result: "PASS", actualSubscribers: 2, subscriberVariance: 0 });
  });
});

