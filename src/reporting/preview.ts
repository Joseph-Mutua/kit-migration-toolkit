import type { NormalizedSubscriber, TransformResult } from "../types.js";
import { formatAnalysis } from "../cli/output.js";

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

function subscriberLine(subscriber: NormalizedSubscriber): string {
  return [
    maskEmail(subscriber.email).padEnd(34),
    subscriber.status.padEnd(13),
    subscriber.tags.join("|"),
  ].join(" ");
}

export function formatPreview(result: TransformResult, limit = 5): string {
  const ready = result.ready.slice(0, limit).map(subscriberLine);
  const rejected = result.rejected
    .slice(0, limit)
    .map((record) => `row ${record.rowNumber}: ${maskEmail(record.email)} — ${record.reason}`);
  return [
    formatAnalysis(result.analysis),
    "",
    `Ready sample (first ${Math.min(limit, result.ready.length)}; email addresses masked):`,
    ...ready,
    "",
    `Rejected sample (first ${Math.min(limit, result.rejected.length)}):`,
    ...(rejected.length > 0 ? rejected : ["None"]),
    "",
    "Preview is read-only. No files were written and no Kit API request was made.",
  ].join("\n");
}

