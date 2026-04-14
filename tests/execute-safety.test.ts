import { describe, expect, it } from "vitest";
import { assertSafeExecuteData } from "../src/migration/migrate.js";
import type { TransformResult } from "../src/types.js";

function result(email: string): TransformResult {
  return {
    ready: [{
      email, firstName: "Test", status: "subscribed", tags: [], fields: {}, sourceRows: [2],
      updatedAt: null, consentAt: null, consentSource: null,
    }],
    suppressed: [],
    rejected: [],
    analysis: {
      sourceRows: 1, structurallyValidRows: 1, invalidRows: 0, duplicateRows: 0,
      uniqueValidRecords: 1, readyForMigration: 1, suppressed: 0, unsubscribed: 0,
      bouncedOrCleaned: 0, complained: 0, tagsDiscovered: [], customFields: [],
    },
  };
}

describe("execute safety", () => {
  it("blocks reserved fixture domains", () => {
    expect(() => assertSafeExecuteData(result("synthetic@example.test"))).toThrow("Execute blocked");
  });

  it("allows non-reserved tester-owned addresses", () => {
    expect(() => assertSafeExecuteData(result("owned-alias@example.com"))).not.toThrow();
  });
});

