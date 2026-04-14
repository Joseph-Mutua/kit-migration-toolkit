import { join, resolve } from "node:path";
import { writeCsvFile } from "../csv/writer.js";
import type { TransformResult } from "../types.js";

export interface TransformOutputPaths {
  ready: string;
  suppressed: string;
  rejected: string;
}

export async function writeTransformOutputs(
  result: TransformResult,
  outputDirectory: string,
): Promise<TransformOutputPaths> {
  const directory = resolve(outputDirectory);
  const customFields = result.analysis.customFields;
  const readyPath = await writeCsvFile(
    join(directory, "kit-ready.csv"),
    ["Email address", "First name", ...customFields, "Tags", "Source rows"],
    result.ready.map((subscriber) => ({
      "Email address": subscriber.email,
      "First name": subscriber.firstName,
      ...subscriber.fields,
      Tags: subscriber.tags.join(", "),
      "Source rows": subscriber.sourceRows.join("|"),
    })),
  );
  const suppressedPath = await writeCsvFile(
    join(directory, "suppressed.csv"),
    ["email_address", "status", "source_rows", "consent_at", "consent_source"],
    result.suppressed.map((subscriber) => ({
      email_address: subscriber.email,
      status: subscriber.status,
      source_rows: subscriber.sourceRows.join("|"),
      consent_at: subscriber.consentAt ?? "",
      consent_source: subscriber.consentSource ?? "",
    })),
  );
  const rejectedPath = await writeCsvFile(
    join(directory, "rejected.csv"),
    ["source_row", "email", "reason", "details"],
    result.rejected.map((rejection) => ({
      source_row: rejection.rowNumber,
      email: rejection.email,
      reason: rejection.reason,
      details: rejection.details ?? "",
    })),
  );
  return { ready: readyPath, suppressed: suppressedPath, rejected: rejectedPath };
}

