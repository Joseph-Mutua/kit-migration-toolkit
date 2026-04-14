import type { KitSubscriber, NormalizedSubscriber } from "../types.js";
import type { KitClient } from "./client.js";
import { collectCursorPages } from "./pagination.js";

export async function upsertSubscriber(
  client: Pick<KitClient, "request">,
  subscriber: NormalizedSubscriber,
): Promise<KitSubscriber> {
  const response = await client.request<{ subscriber: KitSubscriber }>("subscribers", {
    method: "POST",
    body: {
      email_address: subscriber.email,
      first_name: subscriber.firstName || null,
      state: "active",
      fields: subscriber.fields,
    },
  });
  return response.subscriber;
}

export async function listSubscribers(
  client: Pick<KitClient, "request">,
  query: Record<string, string | number | boolean> = { status: "all" },
): Promise<KitSubscriber[]> {
  return collectCursorPages<KitSubscriber>(client, "subscribers", "subscribers", query);
}

export async function findSubscriberByEmail(
  client: Pick<KitClient, "request">,
  emailAddress: string,
): Promise<KitSubscriber | null> {
  const response = await client.request<{ subscribers: KitSubscriber[] }>("subscribers", {
    query: { email_address: emailAddress, status: "all", per_page: 10 },
  });
  return response.subscribers.find((subscriber) => subscriber.email_address === emailAddress) ?? null;
}

