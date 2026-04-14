import { describe, expect, it, vi } from "vitest";
import { KitClient } from "../src/kit/client.js";
import { executeMigration, type ExecutionDependencies } from "../src/migration/execute.js";
import type { NormalizedSubscriber } from "../src/types.js";

const ready: NormalizedSubscriber[] = [
  {
    email: "a@example.test", firstName: "A", status: "subscribed",
    tags: ["migration-test", "source-ai-guide"], fields: { role: "Designer" },
    sourceRows: [2], updatedAt: null, consentAt: null, consentSource: null,
  },
  {
    email: "b@example.test", firstName: "B", status: "subscribed",
    tags: ["migration-test"], fields: { role: "Writer" },
    sourceRows: [3], updatedAt: null, consentAt: null, consentSource: null,
  },
];

describe("migration execution", () => {
  it("ensures resources, upserts subscribers, and assigns every tag", async () => {
    let subscriberId = 0;
    const dependencies: ExecutionDependencies = {
      ensureField: vi.fn(async (_client, label) => ({ id: 1, key: label, label, name: `ck_${label}` })),
      ensureTag: vi.fn(async (_client, name) => ({ id: name === "migration-test" ? 10 : 11, name })),
      upsertSubscriber: vi.fn(async (_client, subscriber) => ({
        id: ++subscriberId, email_address: subscriber.email, first_name: subscriber.firstName,
        state: "active", fields: subscriber.fields,
      })),
      assignTag: vi.fn(async (_client, _tagId, id) => ({
        id, email_address: "test@example.test", first_name: null, state: "active", fields: {},
      })),
    };
    const client = new KitClient({ apiKey: "unused", fetchImplementation: vi.fn() });
    const stats = await executeMigration(client, ready, ["role"], {
      batchSize: 1,
      concurrency: 1,
      dependencies,
    });
    expect(stats).toMatchObject({
      attempted: 2, successful: 2, failed: 0, subscribersUpserted: 2,
      tagsEnsured: 2, tagAssignments: 3,
    });
  });

  it("logs subscriber failures without assigning tags", async () => {
    const dependencies: ExecutionDependencies = {
      ensureField: vi.fn(async (_client, label) => ({ id: 1, key: label, label, name: label })),
      ensureTag: vi.fn(async (_client, name) => ({ id: 10, name })),
      upsertSubscriber: vi.fn(async () => { throw new Error("bad record"); }),
      assignTag: vi.fn(),
    };
    const client = new KitClient({ apiKey: "unused", fetchImplementation: vi.fn() });
    const stats = await executeMigration(client, ready.slice(0, 1), ["role"], { dependencies });
    expect(stats).toMatchObject({ attempted: 1, successful: 0, failed: 1 });
    expect(stats.failures[0]).toMatchObject({ email: "a@example.test", stage: "subscriber" });
    expect(dependencies.assignTag).not.toHaveBeenCalled();
  });
});

