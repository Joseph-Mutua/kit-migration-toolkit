export interface KitClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetchImplementation?: typeof fetch;
  sleep?: (milliseconds: number) => Promise<void>;
  maxRetries?: number;
  baseDelayMs?: number;
}

export class KitApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryable: boolean,
    readonly details: unknown,
  ) {
    super(message);
    this.name = "KitApiError";
  }
}

const retryableStatuses = new Set([429, 500, 502, 503, 504]);

function retryAfterMilliseconds(response: Response): number | null {
  const value = response.headers.get("retry-after");
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return null;
  return Math.max(0, date.valueOf() - Date.now());
}

async function responseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export class KitClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImplementation: typeof fetch;
  private readonly sleep: (milliseconds: number) => Promise<void>;
  private readonly maxRetries: number;
  private readonly baseDelayMs: number;

  constructor(options: KitClientOptions) {
    if (!options.apiKey.trim()) throw new Error("KIT_API_KEY is required for execute mode");
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? "https://api.kit.com/v4").replace(/\/$/, "");
    this.fetchImplementation = options.fetchImplementation ?? fetch;
    this.sleep = options.sleep ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)));
    this.maxRetries = options.maxRetries ?? 4;
    this.baseDelayMs = options.baseDelayMs ?? 1000;
  }

  async request<T>(
    path: string,
    options: { method?: string; body?: unknown; query?: Record<string, string | number | boolean> } = {},
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}/${path.replace(/^\//, "")}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      url.searchParams.set(key, String(value));
    }

    for (let attempt = 0; ; attempt += 1) {
      let response: Response;
      try {
        const requestInit: RequestInit = {
          method: options.method ?? "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-Kit-Api-Key": this.apiKey,
          },
        };
        if (options.body !== undefined) requestInit.body = JSON.stringify(options.body);
        response = await this.fetchImplementation(url, requestInit);
      } catch (error) {
        if (attempt >= this.maxRetries) throw error;
        await this.sleep(this.baseDelayMs * 2 ** attempt);
        continue;
      }

      const body = await responseBody(response);
      if (response.ok) return body as T;

      const retryable = retryableStatuses.has(response.status);
      if (retryable && attempt < this.maxRetries) {
        const delay = retryAfterMilliseconds(response) ?? this.baseDelayMs * 2 ** attempt;
        await this.sleep(delay);
        continue;
      }
      const apiMessage =
        typeof body === "object" && body !== null && "errors" in body
          ? String((body as { errors: unknown }).errors)
          : typeof body === "string"
            ? body
            : `HTTP ${response.status}`;
      throw new KitApiError(`Kit API request failed: ${apiMessage}`, response.status, retryable, body);
    }
  }
}
