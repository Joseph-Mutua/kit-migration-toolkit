const truthy = new Set(["true", "yes", "1", "y"]);
const falsey = new Set(["false", "no", "0", "n", ""]);

export function normalizeText(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

export function normalizeName(value: unknown): string {
  return normalizeText(value);
}

export function normalizeBoolean(value: unknown): boolean | null {
  const normalized = normalizeText(value).toLowerCase();
  if (truthy.has(normalized)) return true;
  if (falsey.has(normalized)) return false;
  return null;
}

export function normalizeFields(
  raw: Record<string, string>,
  fieldColumns: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(fieldColumns).map(([destination, source]) => [
      destination,
      normalizeText(raw[source]),
    ]),
  );
}

