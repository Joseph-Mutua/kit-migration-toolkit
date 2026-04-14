import { describe, expect, it } from "vitest";
import { maskEmail } from "../src/reporting/preview.js";

describe("safe preview", () => {
  it("masks the local part while preserving the domain for diagnosis", () => {
    expect(maskEmail("joseph@example.com")).toBe("jo****@example.com");
    expect(maskEmail("a@example.com")).toBe("a***@example.com");
  });
});

