export type RawRow = Record<string, string>;

export type CanonicalStatus =
  | "subscribed"
  | "unsubscribed"
  | "cleaned"
  | "complained";

export interface SourceRecord {
  rowNumber: number;
  raw: RawRow;
}

export interface NormalizedSubscriber {
  email: string;
  firstName: string;
  status: CanonicalStatus;
  tags: string[];
  fields: Record<string, string>;
  sourceRows: number[];
  updatedAt: string | null;
  consentAt: string | null;
  consentSource: string | null;
}

export interface RejectedRecord {
  rowNumber: number;
  email: string;
  reason: string;
  details?: string;
  raw: RawRow;
}

export interface MigrationAnalysis {
  sourceRows: number;
  structurallyValidRows: number;
  invalidRows: number;
  duplicateRows: number;
  uniqueValidRecords: number;
  readyForMigration: number;
  suppressed: number;
  unsubscribed: number;
  bouncedOrCleaned: number;
  complained: number;
  tagsDiscovered: string[];
  customFields: string[];
}

export interface TransformResult {
  ready: NormalizedSubscriber[];
  suppressed: NormalizedSubscriber[];
  rejected: RejectedRecord[];
  analysis: MigrationAnalysis;
}

export interface KitSubscriber {
  id: number;
  email_address: string;
  first_name: string | null;
  state: string;
  fields: Record<string, string | null>;
  created_at?: string;
}

export interface KitTag {
  id: number;
  name: string;
  created_at?: string;
}

export interface KitCustomField {
  id: number;
  key: string;
  label: string;
  name: string;
}

export interface ExecutionFailure {
  sourceRows: number[];
  email: string;
  stage: "subscriber" | "tag" | "checkpoint";
  reason: string;
  retryable: boolean;
}

export interface ExecutionStats {
  attempted: number;
  successful: number;
  failed: number;
  subscribersUpserted: number;
  tagsEnsured: number;
  tagAssignments: number;
  failures: ExecutionFailure[];
}

export interface MigrationReport {
  migrationId: string;
  mode: "dry-run" | "execute";
  startedAt: string;
  completedAt: string;
  durationMs: number;
  sourceFile: string;
  configFile: string;
  migrationTag: string | null;
  expectedTagCounts: Record<string, number>;
  analysis: MigrationAnalysis;
  execution: ExecutionStats;
}

export interface ReconciliationResult {
  migrationId: string;
  checkedAt: string;
  expectedSubscribers: number;
  actualSubscribers: number;
  subscriberVariance: number;
  tagCounts: Array<{ tag: string; expected: number; actual: number; variance: number }>;
  result: "PASS" | "FAIL";
}
