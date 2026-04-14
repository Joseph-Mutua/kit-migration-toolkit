import { describe, expect, it } from "vitest";
import { migrationConfigSchema } from "../src/config/schema.js";
import { mapSubscriber } from "../src/mapping/mapper.js";
import type { NormalizedSubscriber } from "../src/types.js";

const subscriber: NormalizedSubscriber = {
  email: "anna@example.test",
  firstName: "Anna",
  status: "subscribed",
  tags: ["ai-guide", "unknown-source-tag"],
  fields: { "Acquisition Source": "AI Guide" },
  sourceRows: [2],
  updatedAt: null,
  consentAt: null,
  consentSource: null,
};

describe("configurable mapping", () => {
  it("maps known tags, drops unknowns, adds the migration tag, and normalizes field keys", () => {
    const config = migrationConfigSchema.parse({
      columns: { email: "EMAIL", status: "STATUS" },
      tagMap: { "AI Guide": "source-ai-guide" },
      includeUnmappedTags: false,
      migrationTag: "Migration: August",
    });
    expect(mapSubscriber(subscriber, config)).toMatchObject({
      tags: ["migration-august", "source-ai-guide"],
      fields: { acquisition_source: "AI Guide" },
    });
  });

  it("can preserve normalized unmapped tags", () => {
    const config = migrationConfigSchema.parse({
      columns: { email: "EMAIL", status: "STATUS" },
      includeUnmappedTags: true,
    });
    expect(mapSubscriber(subscriber, config).tags).toContain("unknown-source-tag");
  });
});

