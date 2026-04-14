import { z } from "zod";

const nonEmptyHeader = z.string().trim().min(1);

export const migrationConfigSchema = z.object({
  sourceName: z.string().trim().min(1).default("Generic CSV"),
  delimiter: z.string().length(1).default(","),
  tagDelimiter: z.string().min(1).default(","),
  columns: z.object({
    email: nonEmptyHeader,
    firstName: nonEmptyHeader.optional(),
    status: nonEmptyHeader,
    tags: nonEmptyHeader.optional(),
    updatedAt: nonEmptyHeader.optional(),
    consentAt: nonEmptyHeader.optional(),
    consentSource: nonEmptyHeader.optional(),
    fields: z.record(z.string().trim().min(1), nonEmptyHeader).default({}),
  }),
  statusAliases: z.record(z.string(), z.string()).default({
    subscribed: "subscribed",
    active: "subscribed",
    unsubscribed: "unsubscribed",
    cancelled: "unsubscribed",
    cleaned: "cleaned",
    bounced: "cleaned",
    complained: "complained",
  }),
  tagMap: z.record(z.string(), z.string()).default({}),
  includeUnmappedTags: z.boolean().default(true),
  migrationTag: z.string().trim().min(1).optional(),
});

export type MigrationConfig = z.infer<typeof migrationConfigSchema>;

