import { describe, expect, it } from "vitest";
import { deduplicateSubscribers } from "../src/migration/deduplicate.js";
import type { NormalizedSubscriber } from "../src/types.js";

function subscriber(overrides: Partial<NormalizedSubscriber>): NormalizedSubscriber {
  return {
    email: "joseph@example.test",
    firstName: "Joseph",
    status: "subscribed",
    tags: [],
    fields: {},
    sourceRows: [2],
    updatedAt: null,
    consentAt: "2026-01-01T00:00:00.000Z",
    consentSource: "Form",
    ...overrides,
  };
}

describe("deduplication", () => {
  it("unions tags, keeps latest non-empty fields, and uses restrictive consent", () => {
    const result = deduplicateSubscribers([
      subscriber({ tags: ["newsletter"], fields: { company: "Old Co", role: "Designer" } }),
      subscriber({
        firstName: "Joe",
        status: "unsubscribed",
        tags: ["customer-course"],
        fields: { company: "New Co", role: "" },
        sourceRows: [7],
        updatedAt: "2026-07-01T00:00:00.000Z",
      }),
    ]);
    expect(result.duplicateRows).toBe(1);
    expect(result.records[0]).toMatchObject({
      firstName: "Joe",
      status: "unsubscribed",
      tags: ["customer-course", "newsletter"],
      fields: { company: "New Co", role: "Designer" },
      sourceRows: [2, 7],
    });
  });

  it("gives complaint status the highest precedence", () => {
    const result = deduplicateSubscribers([
      subscriber({ status: "subscribed" }),
      subscriber({ status: "cleaned", sourceRows: [3] }),
      subscriber({ status: "complained", sourceRows: [4] }),
    ]);
    expect(result.records[0]?.status).toBe("complained");
  });
});

