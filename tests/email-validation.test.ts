import { describe, expect, it } from "vitest";
import { isValidEmail, validateEmail } from "../src/validation/email.js";

describe("email validation", () => {
  it.each([
    "test@example.com",
    "first.last+migration@example.co.uk",
    "creator_01@example.test",
  ])("accepts %s", (email) => expect(isValidEmail(email)).toBe(true));

  it.each([
    ["", "email_required"],
    ["foo@", "email_invalid_structure"],
    ["foo", "email_invalid_structure"],
    ["foo@localhost", "email_domain_missing_dot"],
    ["foo..bar@example.com", "email_consecutive_dots"],
    ["foo @example.com", "email_contains_whitespace"],
    ["foo@-example.com", "email_domain_invalid"],
  ])("rejects %s as %s", (email, reason) => {
    expect(validateEmail(email)).toEqual({ valid: false, reason });
  });
});

