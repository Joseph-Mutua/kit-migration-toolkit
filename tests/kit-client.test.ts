import { describe, expect, it, vi } from "vitest";
import { KitApiError, KitClient } from "../src/kit/client.js";

function jsonResponse(body: unknown, status: number, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("Kit API client", () => {
  it("sends API key auth and returns JSON", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ ok: true }, 200));
    const client = new KitClient({ apiKey: "secret", fetchImplementation: request });
    await expect(client.request("tags")).resolves.toEqual({ ok: true });
    expect(new Headers(request.mock.calls[0]?.[1]?.headers).get("X-Kit-Api-Key")).toBe("secret");
  });

  it("honors Retry-After for 429 and retries", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ errors: ["rate limited"] }, 429, { "retry-after": "2" }))
      .mockResolvedValueOnce(jsonResponse({ tags: [] }, 200));
    const sleep = vi.fn(async () => undefined);
    const client = new KitClient({ apiKey: "secret", fetchImplementation: request, sleep });
    await expect(client.request("tags")).resolves.toEqual({ tags: [] });
    expect(sleep).toHaveBeenCalledWith(2000);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("uses exponential delays for retryable server failures", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ errors: ["busy"] }, 503))
      .mockResolvedValueOnce(jsonResponse({ errors: ["busy"] }, 500))
      .mockResolvedValueOnce(jsonResponse({ ok: true }, 200));
    const sleep = vi.fn(async () => undefined);
    const client = new KitClient({
      apiKey: "secret",
      fetchImplementation: request,
      sleep,
      baseDelayMs: 100,
    });
    await client.request("subscribers");
    expect(sleep.mock.calls).toEqual([[100], [200]]);
  });

  it("does not retry authentication failures", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ errors: ["Unauthorized"] }, 401));
    const client = new KitClient({ apiKey: "bad", fetchImplementation: request });
    await expect(client.request("tags")).rejects.toMatchObject<Partial<KitApiError>>({
      status: 401,
      retryable: false,
    });
    expect(request).toHaveBeenCalledTimes(1);
  });
});

