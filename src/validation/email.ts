export type EmailValidationResult =
  | { valid: true }
  | { valid: false; reason: string };

export function validateEmail(email: string): EmailValidationResult {
  if (email.length === 0) return { valid: false, reason: "email_required" };
  if (email.length > 254) return { valid: false, reason: "email_too_long" };
  if (/\s/.test(email)) return { valid: false, reason: "email_contains_whitespace" };
  if (email.includes("..")) return { valid: false, reason: "email_consecutive_dots" };

  const match = /^([^@]+)@([^@]+)$/.exec(email);
  if (!match) return { valid: false, reason: "email_invalid_structure" };
  const local = match[1] ?? "";
  const domain = match[2] ?? "";
  if (local.length > 64) return { valid: false, reason: "email_local_part_too_long" };
  if (local.startsWith(".") || local.endsWith(".")) {
    return { valid: false, reason: "email_local_part_dot_boundary" };
  }
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)) {
    return { valid: false, reason: "email_local_part_invalid" };
  }
  if (!domain.includes(".")) return { valid: false, reason: "email_domain_missing_dot" };
  if (
    !domain
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  ) {
    return { valid: false, reason: "email_domain_invalid" };
  }
  return { valid: true };
}

export function isValidEmail(email: string): boolean {
  return validateEmail(email).valid;
}

