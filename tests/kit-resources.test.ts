import { describe, expect, it, vi } from "vitest";
import { ensureCustomField } from "../src/kit/fields.js";
import { collectCursorPages } from "../src/kit/pagination.js";
import { upsertSubscriber } from "../src/kit/subscribers.js";
import { assignTag, ensureTag } from "../src/kit/tags.js";
import type { NormalizedSubscriber } from "../src/types.js";

describe("Kit resource operations", () => {
  it("upserts eligible subscribers with active state and mapped fields", async () => {
    const request = vi.fn().mockResolvedValue({ subscriber: { id: 1, email_address: "a@example.test" } });
    const subscriber: NormalizedSubscriber = {
      email: "a@example.test", firstName: "Anna", status: "subscribed", tags: [],
      fields: { role: "Designer" }, sourceRows: [2], updatedAt: null, consentAt: null, consentSource: null,
    };
    await upsertSubscriber({ request }, subscriber);
    expect(request).toHaveBeenCalledWith("subscribers", {
      method: "POST",
      body: { email_address: "a@example.test", first_name: "Anna", state: "active", fields: { role: "Designer" } },
    });
  });

  it("uses idempotent create endpoints for tags and custom fields", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({ tag: { id: 7, name: "source-ai-guide" } })
      .mockResolvedValueOnce({ custom_field: { id: 8, key: "role", label: "role", name: "ck_field_8_role" } });
    await expect(ensureTag({ request }, "source-ai-guide")).resolves.toMatchObject({ id: 7 });
    await expect(ensureCustomField({ request }, "role")).resolves.toMatchObject({ id: 8 });
  });

  it("assigns a tag by subscriber and tag IDs", async () => {
    const request = vi.fn().mockResolvedValue({ subscriber: { id: 2 } });
    await assignTag({ request }, 7, 2);
    expect(request).toHaveBeenCalledWith("tags/7/subscribers/2", { method: "POST", body: {} });
  });

  it("collects cursor-paginated resources", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({ tags: [{ id: 2 }], pagination: { has_next_page: true, end_cursor: "next" } })
      .mockResolvedValueOnce({ tags: [{ id: 1 }], pagination: { has_next_page: false, end_cursor: "done" } });
    await expect(collectCursorPages<{ id: number }>({ request }, "tags", "tags")).resolves.toEqual([
      { id: 2 }, { id: 1 },
    ]);
    expect(request.mock.calls[1]?.[1]).toMatchObject({ query: { after: "next" } });
  });
});

