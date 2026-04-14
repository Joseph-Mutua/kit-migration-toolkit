import { z } from "zod";

export const normalizedSubscriberSchema = z.object({
  email: z.string().min(3).max(254),
  firstName: z.string().max(255),
  status: z.enum(["subscribed", "unsubscribed", "cleaned", "complained"]),
  tags: z.array(z.string().min(1).max(100)),
  fields: z.record(z.string(), z.string().max(1000)),
  sourceRows: z.array(z.number().int().positive()).min(1),
  updatedAt: z.string().datetime({ offset: true }).nullable(),
  consentAt: z.string().datetime({ offset: true }).nullable(),
  consentSource: z.string().max(500).nullable(),
});

