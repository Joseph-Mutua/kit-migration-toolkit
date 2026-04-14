import type { KitCustomField } from "../types.js";
import type { KitClient } from "./client.js";
import { collectCursorPages } from "./pagination.js";

export async function listCustomFields(
  client: Pick<KitClient, "request">,
): Promise<KitCustomField[]> {
  return collectCursorPages<KitCustomField>(client, "custom_fields", "custom_fields");
}

export async function ensureCustomField(
  client: Pick<KitClient, "request">,
  label: string,
): Promise<KitCustomField> {
  const response = await client.request<{ custom_field: KitCustomField }>("custom_fields", {
    method: "POST",
    body: { label },
  });
  return response.custom_field;
}

