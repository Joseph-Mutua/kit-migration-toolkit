import type { CanonicalStatus } from "../types.js";
import { normalizeText } from "./fields.js";

const canonicalStatuses = new Set<CanonicalStatus>([
  "subscribed",
  "unsubscribed",
  "cleaned",
  "complained",
]);

export function normalizeStatus(
  value: unknown,
  aliases: Readonly<Record<string, string>>,
): CanonicalStatus | null {
  const normalized = normalizeText(value).toLowerCase();
  const mapped = normalizeText(aliases[normalized] ?? normalized).toLowerCase();
  return canonicalStatuses.has(mapped as CanonicalStatus)
    ? (mapped as CanonicalStatus)
    : null;
}

