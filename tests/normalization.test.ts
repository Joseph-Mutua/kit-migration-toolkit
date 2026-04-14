import { describe, expect, it } from "vitest";
import { normalizeEmail } from "../src/normalization/email.js";
import { normalizeBoolean, normalizeName } from "../src/normalization/fields.js";
import { normalizeStatus } from "../src/normalization/status.js";
import { normalizeTag, normalizeTags } from "../src/normalization/tags.js";

describe("normalization", () => {
  it("normalizes email identity", () => {
    expect(normalizeEmail(" TEST@EXAMPLE.COM ")).toBe("test@example.com");
  });

  it("trims names without inventing capitalization", () => {
    expect(normalizeName("  Mary   Jane ")).toBe("Mary Jane");
  });

  it.each([["TRUE", true], [" yes ", true], ["0", false], ["N", false]])(
    "normalizes boolean-like %s",
    (value, expected) => expect(normalizeBoolean(value)).toBe(expected),
  );

  it("returns null for ambiguous booleans", () => {
    expect(normalizeBoolean("sometimes")).toBeNull();
  });

  it("normalizes and de-duplicates tags", () => {
    expect(normalizeTag(" Interest: AI ")).toBe("interest-ai");
    expect(normalizeTags(["VIP", " vip ", "Café & Design"])).toEqual([
      "cafe-and-design",
      "vip",
    ]);
  });

  it("maps status aliases to the canonical consent vocabulary", () => {
    expect(normalizeStatus("Cancelled", { cancelled: "unsubscribed" })).toBe("unsubscribed");
    expect(normalizeStatus("unknown", {})).toBeNull();
  });
});

