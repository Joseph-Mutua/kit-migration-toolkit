import type { MigrationAnalysis } from "../types.js";

function row(label: string, value: string | number): string {
  return `${label.padEnd(30)}${String(value).padStart(10)}`;
}

export function formatAnalysis(analysis: MigrationAnalysis): string {
  return [
    "Migration Analysis",
    "------------------",
    row("Source rows:", analysis.sourceRows.toLocaleString()),
    row("Structurally valid rows:", analysis.structurallyValidRows.toLocaleString()),
    row("Duplicate rows merged:", analysis.duplicateRows.toLocaleString()),
    row("Invalid rows:", analysis.invalidRows.toLocaleString()),
    row("Unsubscribed:", analysis.unsubscribed.toLocaleString()),
    row("Bounced / cleaned:", analysis.bouncedOrCleaned.toLocaleString()),
    row("Complained:", analysis.complained.toLocaleString()),
    "",
    row("Tags discovered:", analysis.tagsDiscovered.length.toLocaleString()),
    row("Custom fields:", analysis.customFields.length.toLocaleString()),
    "",
    row("READY FOR MIGRATION:", analysis.readyForMigration.toLocaleString()),
  ].join("\n");
}

