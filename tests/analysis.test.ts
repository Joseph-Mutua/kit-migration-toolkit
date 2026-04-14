import { describe, expect, it } from "vitest";
import { migrationConfigSchema } from "../src/config/schema.js";
import { transformRecords } from "../src/migration/analyze.js";

const config = migrationConfigSchema.parse({
  sourceName: "Test",
  columns: { email: "EMAIL", firstName: "FNAME", status: "STATUS", tags: "TAGS" },
  tagMap: { Newsletter: "newsletter-weekly" },
  migrationTag: "migration-test",
});

describe("migration analysis pipeline", () => {
  it("validates, maps, deduplicates, suppresses, and balances source records", () => {
    const result = transformRecords(
      [
        { rowNumber: 2, raw: { EMAIL: "Anna@example.test", FNAME: "Anna", STATUS: "subscribed", TAGS: "Newsletter" } },
        { rowNumber: 3, raw: { EMAIL: " anna@example.test ", FNAME: "", STATUS: "active", TAGS: "VIP" } },
        { rowNumber: 4, raw: { EMAIL: "sam@example.test", FNAME: "Sam", STATUS: "unsubscribed", TAGS: "Newsletter" } },
        { rowNumber: 5, raw: { EMAIL: "bad@", FNAME: "Bad", STATUS: "subscribed", TAGS: "" } },
      ],
      config,
    );

    expect(result.analysis).toMatchObject({
      sourceRows: 4,
      structurallyValidRows: 3,
      invalidRows: 1,
      duplicateRows: 1,
      uniqueValidRecords: 2,
      readyForMigration: 1,
      suppressed: 1,
      unsubscribed: 1,
    });
    expect(result.ready[0]).toMatchObject({
      email: "anna@example.test",
      tags: ["migration-test", "newsletter-weekly", "vip"],
    });
    expect(result.rejected[0]?.reason).toBe("email_invalid_structure");
  });
});

