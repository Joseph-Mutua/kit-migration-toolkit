import { describe, expect, it } from "vitest";
import { migrationConfigSchema } from "../src/config/schema.js";
import { validateSubscriber } from "../src/validation/subscriber.js";

const config = migrationConfigSchema.parse({
  sourceName: "Test",
  columns: {
    email: "EMAIL",
    firstName: "FNAME",
    status: "STATUS",
    tags: "TAGS",
    consentAt: "CONSENT_AT",
    consentSource: "CONSENT_SOURCE",
    fields: { company: "COMPANY" },
  },
});

describe("subscriber validation", () => {
  it("normalizes a valid source record", () => {
    const result = validateSubscriber(
      {
        rowNumber: 2,
        raw: {
          EMAIL: " ANNA@EXAMPLE.TEST ",
          FNAME: " Anna ",
          STATUS: "active",
          TAGS: "Newsletter,Interest: AI",
          COMPANY: " Studio North ",
          CONSENT_AT: "2026-08-01T10:00:00Z",
          CONSENT_SOURCE: " AI Guide ",
        },
      },
      config,
    );
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.subscriber).toMatchObject({
        email: "anna@example.test",
        firstName: "Anna",
        status: "subscribed",
        tags: ["interest-ai", "newsletter"],
        fields: { company: "Studio North" },
      });
    }
  });

  it("rejects missing consent evidence for an active subscriber", () => {
    const result = validateSubscriber(
      {
        rowNumber: 9,
        raw: { EMAIL: "a@example.test", STATUS: "subscribed", CONSENT_AT: "", CONSENT_SOURCE: "" },
      },
      config,
    );
    expect(result).toMatchObject({ valid: false, rejection: { reason: "consent_at_required" } });
  });

  it("keeps suppressed records without requiring historic consent evidence", () => {
    const result = validateSubscriber(
      {
        rowNumber: 10,
        raw: { EMAIL: "a@example.test", STATUS: "unsubscribed", CONSENT_AT: "", CONSENT_SOURCE: "" },
      },
      config,
    );
    expect(result).toMatchObject({ valid: true, subscriber: { status: "unsubscribed" } });
  });
});

