import { describe, expect, it, vi } from "vitest";
import { KitClient } from "../src/kit/client.js";
import { executeMigration, type ExecutionDependencies } from "../src/migration/execute.js";
import type { NormalizedSubscriber } from "../src/types.js";

describe("idempotency", () => {
  it("rerunning the same migration creates no duplicate logical subscribers or tag assignments", async () => {
    const subscribers = new Map<string, number>();
    const tags = new Map<string, number>();
    const assignments = new Set<string>();
    const dependencies: ExecutionDependencies = {
      ensureField: vi.fn(async (_client, label) => ({ id: 1, key: label, label, name: label })),
      ensureTag: vi.fn(async (_client, name) => {
        if (!tags.has(name)) tags.set(name, tags.size + 1);
        return { id: tags.get(name)!, name };
      }),
      upsertSubscriber: vi.fn(async (_client, subscriber) => {
        if (!subscribers.has(subscriber.email)) subscribers.set(subscriber.email, subscribers.size + 1);
        return { id: subscribers.get(subscriber.email)!, email_address: subscriber.email, first_name: null, state: "active", fields: {} };
      }),
      assignTag: vi.fn(async (_client, tagId, subscriberId) => {
        assignments.add(`${tagId}:${subscriberId}`);
        return { id: subscriberId, email_address: "", first_name: null, state: "active", fields: {} };
      }),
    };
    const ready: NormalizedSubscriber[] = [{
      email: "owned@example.com", firstName: "Owned", status: "subscribed",
      tags: ["migration-test", "source-ai-guide"], fields: { role: "Designer" },
      sourceRows: [2], updatedAt: null, consentAt: null, consentSource: null,
    }];
    const client = new KitClient({ apiKey: "unused", fetchImplementation: vi.fn() });
    await executeMigration(client, ready, ["role"], { dependencies });
    await executeMigration(client, ready, ["role"], { dependencies });
    expect(subscribers.size).toBe(1);
    expect(tags.size).toBe(2);
    expect(assignments.size).toBe(2);
  });
});

