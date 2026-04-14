import type { MigrationConfig } from "../config/schema.js";
import { normalizeEmail } from "../normalization/email.js";
import { normalizeFields, normalizeName, normalizeText } from "../normalization/fields.js";
import { normalizeStatus } from "../normalization/status.js";
import { normalizeTags } from "../normalization/tags.js";
import type { NormalizedSubscriber, RejectedRecord, SourceRecord } from "../types.js";
import { validateEmail } from "./email.js";
import { normalizedSubscriberSchema } from "./schema.js";

export type SubscriberValidationResult =
  | { valid: true; subscriber: NormalizedSubscriber }
  | { valid: false; rejection: RejectedRecord };

function reject(record: SourceRecord, email: string, reason: string, details?: string): SubscriberValidationResult {
  const rejection: RejectedRecord = {
    rowNumber: record.rowNumber,
    email,
    reason,
    raw: record.raw,
  };
  if (details !== undefined) rejection.details = details;
  return { valid: false, rejection };
}

function optionalDateTime(value: string): string | null | "invalid" {
  const normalized = normalizeText(value);
  if (!normalized) return null;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.valueOf()) ? "invalid" : parsed.toISOString();
}

export function validateSubscriber(
  record: SourceRecord,
  config: MigrationConfig,
): SubscriberValidationResult {
  const email = normalizeEmail(record.raw[config.columns.email]);
  const emailResult = validateEmail(email);
  if (!emailResult.valid) return reject(record, email, emailResult.reason);

  const status = normalizeStatus(record.raw[config.columns.status], config.statusAliases);
  if (!status) return reject(record, email, "status_unrecognized", record.raw[config.columns.status]);

  const rawTags = config.columns.tags
    ? normalizeText(record.raw[config.columns.tags]).split(config.tagDelimiter)
    : [];
  const tags = normalizeTags(rawTags);
  if (rawTags.some((tag) => normalizeText(tag) && !normalizeTags([tag])[0])) {
    return reject(record, email, "tag_invalid");
  }

  const updatedAt = config.columns.updatedAt
    ? optionalDateTime(record.raw[config.columns.updatedAt] ?? "")
    : null;
  const consentAt = config.columns.consentAt
    ? optionalDateTime(record.raw[config.columns.consentAt] ?? "")
    : null;
  const consentSource = config.columns.consentSource
    ? normalizeText(record.raw[config.columns.consentSource]) || null
    : null;

  if (updatedAt === "invalid") return reject(record, email, "updated_at_invalid");
  if (consentAt === "invalid") return reject(record, email, "consent_at_invalid");
  if (status === "subscribed" && config.columns.consentAt && consentAt === null) {
    return reject(record, email, "consent_at_required");
  }
  if (status === "subscribed" && config.columns.consentSource && consentSource === null) {
    return reject(record, email, "consent_source_required");
  }

  const candidate: NormalizedSubscriber = {
    email,
    firstName: config.columns.firstName
      ? normalizeName(record.raw[config.columns.firstName])
      : "",
    status,
    tags,
    fields: normalizeFields(record.raw, config.columns.fields),
    sourceRows: [record.rowNumber],
    updatedAt,
    consentAt,
    consentSource,
  };
  const schemaResult = normalizedSubscriberSchema.safeParse(candidate);
  if (!schemaResult.success) {
    return reject(
      record,
      email,
      "subscriber_schema_invalid",
      schemaResult.error.issues.map((issue) => issue.message).join("; "),
    );
  }
  return { valid: true, subscriber: candidate };
}

