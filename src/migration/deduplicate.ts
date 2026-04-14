import type { CanonicalStatus, NormalizedSubscriber } from "../types.js";

const restrictionRank: Record<CanonicalStatus, number> = {
  subscribed: 0,
  cleaned: 1,
  unsubscribed: 2,
  complained: 3,
};

function later(left: NormalizedSubscriber, right: NormalizedSubscriber): boolean {
  if (left.updatedAt && right.updatedAt) return right.updatedAt >= left.updatedAt;
  if (right.updatedAt) return true;
  if (left.updatedAt) return false;
  return Math.max(...right.sourceRows) >= Math.max(...left.sourceRows);
}

export function mergeSubscribers(
  left: NormalizedSubscriber,
  right: NormalizedSubscriber,
): NormalizedSubscriber {
  if (left.email !== right.email) throw new Error("Cannot merge different subscriber identities");
  const newer = later(left, right) ? right : left;
  const older = newer === right ? left : right;
  const status =
    restrictionRank[right.status] > restrictionRank[left.status] ? right.status : left.status;
  const fieldKeys = new Set([...Object.keys(older.fields), ...Object.keys(newer.fields)]);
  const fields = Object.fromEntries(
    [...fieldKeys].map((key) => [key, newer.fields[key] || older.fields[key] || ""]),
  );

  return {
    email: left.email,
    firstName: newer.firstName || older.firstName,
    status,
    tags: [...new Set([...left.tags, ...right.tags])].sort(),
    fields,
    sourceRows: [...new Set([...left.sourceRows, ...right.sourceRows])].sort((a, b) => a - b),
    updatedAt: newer.updatedAt ?? older.updatedAt,
    consentAt: newer.consentAt ?? older.consentAt,
    consentSource: newer.consentSource ?? older.consentSource,
  };
}

export function deduplicateSubscribers(records: readonly NormalizedSubscriber[]): {
  records: NormalizedSubscriber[];
  duplicateRows: number;
} {
  const identities = new Map<string, NormalizedSubscriber>();
  for (const record of records) {
    const existing = identities.get(record.email);
    identities.set(record.email, existing ? mergeSubscribers(existing, record) : record);
  }
  return {
    records: [...identities.values()].sort((a, b) => a.email.localeCompare(b.email)),
    duplicateRows: records.length - identities.size,
  };
}

