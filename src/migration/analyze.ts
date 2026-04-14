import type { MigrationConfig } from "../config/schema.js";
import { mapSubscriber } from "../mapping/mapper.js";
import type { MigrationAnalysis, SourceRecord, TransformResult } from "../types.js";
import { validateSubscriber } from "../validation/subscriber.js";
import { deduplicateSubscribers } from "./deduplicate.js";

export function transformRecords(
  sourceRecords: readonly SourceRecord[],
  config: MigrationConfig,
): TransformResult {
  const valid = [];
  const rejected = [];
  const discoveredTags = new Set<string>();

  for (const sourceRecord of sourceRecords) {
    const result = validateSubscriber(sourceRecord, config);
    if (!result.valid) {
      rejected.push(result.rejection);
      continue;
    }
    result.subscriber.tags.forEach((tag) => discoveredTags.add(tag));
    valid.push(mapSubscriber(result.subscriber, config));
  }

  const deduplicated = deduplicateSubscribers(valid);
  const ready = deduplicated.records.filter((record) => record.status === "subscribed");
  const suppressed = deduplicated.records.filter((record) => record.status !== "subscribed");
  const analysis: MigrationAnalysis = {
    sourceRows: sourceRecords.length,
    structurallyValidRows: valid.length,
    invalidRows: rejected.length,
    duplicateRows: deduplicated.duplicateRows,
    uniqueValidRecords: deduplicated.records.length,
    readyForMigration: ready.length,
    suppressed: suppressed.length,
    unsubscribed: suppressed.filter((record) => record.status === "unsubscribed").length,
    bouncedOrCleaned: suppressed.filter((record) => record.status === "cleaned").length,
    complained: suppressed.filter((record) => record.status === "complained").length,
    tagsDiscovered: [...discoveredTags].sort(),
    customFields: Object.keys(config.columns.fields).sort(),
  };

  return { ready, suppressed, rejected, analysis };
}

