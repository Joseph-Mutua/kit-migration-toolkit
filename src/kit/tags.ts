import type { KitSubscriber, KitTag } from "../types.js";
import type { KitClient } from "./client.js";
import { collectCursorPages } from "./pagination.js";

export async function listTags(client: Pick<KitClient, "request">): Promise<KitTag[]> {
  return collectCursorPages<KitTag>(client, "tags", "tags");
}

export async function ensureTag(
  client: Pick<KitClient, "request">,
  name: string,
): Promise<KitTag> {
  const response = await client.request<{ tag: KitTag }>("tags", {
    method: "POST",
    body: { name },
  });
  return response.tag;
}

export async function assignTag(
  client: Pick<KitClient, "request">,
  tagId: number,
  subscriberId: number,
): Promise<KitSubscriber> {
  const response = await client.request<{ subscriber: KitSubscriber }>(
    `tags/${tagId}/subscribers/${subscriberId}`,
    { method: "POST", body: {} },
  );
  return response.subscriber;
}

export async function listSubscribersForTag(
  client: Pick<KitClient, "request">,
  tagId: number,
): Promise<KitSubscriber[]> {
  return collectCursorPages<KitSubscriber>(
    client,
    `tags/${tagId}/subscribers`,
    "subscribers",
    { status: "all" },
  );
}

