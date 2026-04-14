import { listTags, listSubscribersForTag } from "../kit/tags.js";
import type { KitClient } from "../kit/client.js";
import type { MigrationReport, ReconciliationResult } from "../types.js";

export async function reconcileMigration(
  client: KitClient,
  report: MigrationReport,
  now: () => Date = () => new Date(),
): Promise<ReconciliationResult> {
  if (!report.migrationTag) throw new Error("Report has no migrationTag; cohort reconciliation is unsafe");
  const tags = await listTags(client);
  const tagsByName = new Map(tags.map((tag) => [tag.name, tag]));
  const migrationTag = tagsByName.get(report.migrationTag);
  const cohort = migrationTag ? await listSubscribersForTag(client, migrationTag.id) : [];
  const cohortIds = new Set(cohort.map((subscriber) => subscriber.id));
  const cohortEmails = new Set(cohort.map((subscriber) => subscriber.email_address.toLowerCase()));
  const tagCounts: ReconciliationResult["tagCounts"] = [];

  for (const [tagName, expected] of Object.entries(report.expectedTagCounts)) {
    const tag = tagsByName.get(tagName);
    let actual = 0;
    if (tagName === report.migrationTag) {
      actual = cohortEmails.size;
    } else if (tag) {
      const subscribers = await listSubscribersForTag(client, tag.id);
      actual = new Set(subscribers.filter((subscriber) => cohortIds.has(subscriber.id)).map((s) => s.id)).size;
    }
    tagCounts.push({ tag: tagName, expected, actual, variance: actual - expected });
  }
  const expectedSubscribers = report.analysis.readyForMigration;
  const actualSubscribers = cohortEmails.size;
  const subscriberVariance = actualSubscribers - expectedSubscribers;
  const passed = subscriberVariance === 0 && tagCounts.every((tag) => tag.variance === 0);
  return {
    migrationId: report.migrationId,
    checkedAt: now().toISOString(),
    expectedSubscribers,
    actualSubscribers,
    subscriberVariance,
    tagCounts,
    result: passed ? "PASS" : "FAIL",
  };
}

