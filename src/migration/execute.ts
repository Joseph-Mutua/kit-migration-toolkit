import pLimit from "p-limit";
import { ensureCustomField } from "../kit/fields.js";
import type { KitClient } from "../kit/client.js";
import { upsertSubscriber } from "../kit/subscribers.js";
import { assignTag, ensureTag } from "../kit/tags.js";
import type {
  ExecutionFailure,
  ExecutionStats,
  KitCustomField,
  KitSubscriber,
  KitTag,
  NormalizedSubscriber,
} from "../types.js";

export interface ExecutionDependencies {
  ensureField: typeof ensureCustomField;
  ensureTag: typeof ensureTag;
  upsertSubscriber: typeof upsertSubscriber;
  assignTag: typeof assignTag;
}

export interface ExecuteOptions {
  batchSize?: number;
  concurrency?: number;
  startIndex?: number;
  dependencies?: ExecutionDependencies;
  onRecordComplete?: (index: number, stats: ExecutionStats) => Promise<void>;
}

const defaults: ExecutionDependencies = {
  ensureField: ensureCustomField,
  ensureTag,
  upsertSubscriber,
  assignTag,
};

function failureFor(
  subscriber: NormalizedSubscriber,
  stage: ExecutionFailure["stage"],
  error: unknown,
): ExecutionFailure {
  const candidate = error as { message?: string; retryable?: boolean };
  return {
    sourceRows: subscriber.sourceRows,
    email: subscriber.email,
    stage,
    reason: candidate.message ?? String(error),
    retryable: candidate.retryable ?? false,
  };
}

export async function executeMigration(
  client: KitClient,
  ready: readonly NormalizedSubscriber[],
  customFieldKeys: readonly string[],
  options: ExecuteOptions = {},
): Promise<ExecutionStats> {
  const batchSize = options.batchSize ?? 50;
  const concurrency = options.concurrency ?? 2;
  const startIndex = options.startIndex ?? 0;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1000) {
    throw new Error("batchSize must be an integer from 1 to 1000");
  }
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 10) {
    throw new Error("concurrency must be an integer from 1 to 10");
  }
  const dependencies = options.dependencies ?? defaults;
  const fields: KitCustomField[] = [];
  for (const field of customFieldKeys) fields.push(await dependencies.ensureField(client, field));

  const tagNames = [...new Set(ready.flatMap((subscriber) => subscriber.tags))].sort();
  const tags: KitTag[] = [];
  for (const tag of tagNames) tags.push(await dependencies.ensureTag(client, tag));
  const tagIds = new Map(tags.map((tag) => [tag.name, tag.id]));

  const stats: ExecutionStats = {
    attempted: 0,
    successful: 0,
    failed: 0,
    subscribersUpserted: 0,
    tagsEnsured: tags.length,
    tagAssignments: 0,
    failures: [],
  };
  const limit = pLimit(concurrency);

  for (let offset = startIndex; offset < ready.length; offset += batchSize) {
    const batch = ready.slice(offset, offset + batchSize);
    await Promise.all(
      batch.map((subscriber, batchIndex) =>
        limit(async () => {
          const absoluteIndex = offset + batchIndex;
          stats.attempted += 1;
          let created: KitSubscriber;
          try {
            created = await dependencies.upsertSubscriber(client, subscriber);
            stats.subscribersUpserted += 1;
          } catch (error) {
            stats.failed += 1;
            stats.failures.push(failureFor(subscriber, "subscriber", error));
            await options.onRecordComplete?.(absoluteIndex, stats);
            return;
          }

          try {
            for (const tagName of subscriber.tags) {
              const tagId = tagIds.get(tagName);
              if (!tagId) throw new Error(`Tag was not prepared: ${tagName}`);
              await dependencies.assignTag(client, tagId, created.id);
              stats.tagAssignments += 1;
            }
            stats.successful += 1;
          } catch (error) {
            stats.failed += 1;
            stats.failures.push(failureFor(subscriber, "tag", error));
          }
          await options.onRecordComplete?.(absoluteIndex, stats);
        }),
      ),
    );
  }
  return stats;
}

