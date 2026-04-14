import type { KitClient } from "./client.js";

export interface Pagination {
  has_next_page: boolean;
  end_cursor: string | null;
}

export async function collectCursorPages<T>(
  client: Pick<KitClient, "request">,
  path: string,
  key: string,
  query: Record<string, string | number | boolean> = {},
): Promise<T[]> {
  const collected: T[] = [];
  let after: string | null = null;
  do {
    const response = await client.request<Record<string, unknown>>(path, {
      query: { ...query, per_page: 1000, ...(after ? { after } : {}) },
    });
    const items = response[key];
    if (!Array.isArray(items)) throw new Error(`Kit response did not contain ${key}[]`);
    collected.push(...(items as T[]));
    const pagination = response.pagination as Pagination | undefined;
    after = pagination?.has_next_page ? pagination.end_cursor : null;
    if (pagination?.has_next_page && !after) {
      throw new Error("Kit pagination indicated another page without an end cursor");
    }
  } while (after);
  return collected;
}

