import type { MigrationConfig } from "../config/schema.js";
import { normalizeTag, normalizeTags } from "../normalization/tags.js";
import type { NormalizedSubscriber } from "../types.js";

export function buildNormalizedTagMap(
  tagMap: Readonly<Record<string, string>>,
): ReadonlyMap<string, string> {
  return new Map(
    Object.entries(tagMap).map(([source, destination]) => [
      normalizeTag(source),
      normalizeTag(destination),
    ]),
  );
}

export function mapSubscriber(
  subscriber: NormalizedSubscriber,
  config: MigrationConfig,
): NormalizedSubscriber {
  const tagMap = buildNormalizedTagMap(config.tagMap);
  const mappedTags = subscriber.tags.flatMap((sourceTag) => {
    const mapped = tagMap.get(sourceTag);
    if (mapped) return [mapped];
    return config.includeUnmappedTags ? [sourceTag] : [];
  });
  if (config.migrationTag) mappedTags.push(normalizeTag(config.migrationTag));

  return {
    ...subscriber,
    tags: normalizeTags(mappedTags),
    fields: Object.fromEntries(
      Object.entries(subscriber.fields).map(([key, value]) => [
        normalizeTag(key).replaceAll("-", "_"),
        value,
      ]),
    ),
  };
}

