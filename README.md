# Kit Migration Toolkit

A production-style TypeScript CLI that turns messy ESP subscriber exports into
consent-safe, Kit-ready migration data. It supports configurable source
columns, validation, normalization, restrictive deduplication, dry runs,
optional Kit API v4 execution, checkpoint/resume, failure logs, reporting, and
cohort reconciliation.

Built as Project #2 in the CreatorOps Academy portfolio series. Project #1
proved the migration manually; this repository turns those controls into
reusable software.

## Capabilities

```text
CSV → parse → normalize → validate → map → deduplicate
    → eligible / suppressed / rejected
    → preview / Kit-ready CSV / dry-run report
    → optional Kit API execution → checkpoint → reconciliation
```

- Mailchimp, Beehiiv, ActiveCampaign, Substack, and generic JSON presets
- Configurable columns, status aliases, tags, fields, delimiters, and migration tag
- Most-restrictive consent state across duplicate identities
- Latest non-empty profile data and unioned canonical tags
- Guaranteed no-API dry run
- Kit API key authentication through `X-Kit-Api-Key`
- Subscriber upserts; idempotent tag/custom-field creation and assignment
- Cursor pagination and exponential 429/5xx retry behavior
- Batch size, concurrency controls, atomic checkpoints, and safe resume
- JSON/CSV migration reports and NDJSON failure evidence
- Reconciliation scoped to the migration tag, preventing account-wide count confusion
- Reserved `.test`/`.invalid` domains blocked from execute mode

## Requirements and setup

- Node.js 20 or newer
- A Kit API v4 key only for authorized execute/reconcile operations

```bash
npm install
cp .env.example .env # only if running against an authorized Kit account
npm run verify
```

Never commit `.env`, API keys, production exports, reports containing PII, or
checkpoint files. Reports and state are ignored by default.

## Commands

```bash
# Inspect counts and validation outcomes
npm run validate -- fixtures/legacy-subscribers.csv --config config/mailchimp.json

# Write Kit-ready, suppression, and rejection CSVs
npm run transform -- fixtures/legacy-subscribers.csv \
  --config config/mailchimp.json --out reports/transform

# Show a masked, no-write sample
npm run preview -- fixtures/legacy-subscribers.csv \
  --config config/mailchimp.json --limit 5

# Generate JSON/CSV evidence without calling Kit
npm run migrate -- fixtures/legacy-subscribers.csv \
  --config config/mailchimp.json --dry-run \
  --migration-id creatorops-2026-08

# Authorized live execution only; reserved fixtures are blocked
npm run migrate -- owned-test-cohort.csv \
  --config config/mailchimp.json --execute \
  --migration-id creatorops-controlled-2026-08 \
  --batch-size 25 --concurrency 2

# Resume only if source/config fingerprints still match
npm run migrate -- owned-test-cohort.csv \
  --config config/mailchimp.json --execute \
  --migration-id creatorops-controlled-2026-08 --resume

# Compare migration-tag membership and intersected tag counts
npm run reconcile -- creatorops-controlled-2026-08
```

After `npm run build`, the installed binary exposes the same interface:

```bash
kit-migrate validate source.csv --config config/mailchimp.json
kit-migrate transform source.csv --config config/mailchimp.json
kit-migrate preview source.csv --config config/mailchimp.json
kit-migrate migrate source.csv --config config/mailchimp.json --dry-run
kit-migrate migrate source.csv --config config/mailchimp.json --execute
kit-migrate reconcile migration-id
```

## Fixture result

The included 25-row Mailchimp fixture uses reserved `example.test` addresses:

```text
Source rows:                          25
Structurally valid rows:              23
Duplicate rows merged:                 2
Invalid rows:                          2
Unsubscribed:                          3
Bounced / cleaned:                     2
Complained:                            1
Tags discovered:                      12
Custom fields:                         5
READY FOR MIGRATION:                  15
```

The equation reconciles: `25 = 15 ready + 6 suppressed + 2 invalid + 2 duplicate rows merged`.

## Safety model

- `--dry-run` constructs zero Kit clients and makes zero network requests.
- `--execute` is explicit and requires `KIT_API_KEY` at action time.
- Generated/reserved-domain addresses fail closed before any Kit call.
- Unknown/invalid consent status is rejected, never coerced to subscribed.
- A suppressed duplicate outranks an active duplicate.
- Custom fields are created before subscriber upserts; tags before assignments.
- Checkpoints bind to SHA-256 fingerprints of the source and config.
- Out-of-order concurrent completion advances a checkpoint only when the index
  range is contiguous, preventing a skipped subscriber on resume.
- Reconciliation counts other tags only within the migration-tag cohort.

## Project structure

```text
src/cli/            Commander commands and terminal output
src/config/         Zod configuration schema and loader
src/csv/            Strict CSV parsing and deterministic writing
src/normalization/  Email, name, boolean, field, tag, and status rules
src/validation/     Email/subscriber validation and consent requirements
src/mapping/        Config-driven tag/field translation
src/migration/      Analysis, deduplication, execution, checkpoints, reconciliation
src/kit/            API v4 client, cursor pagination, and resource services
src/reporting/      Preview, reports, failure logs, and reconciliation evidence
config/             ESP presets
fixtures/           Offline reserved-domain and live-test templates
tests/              Unit, integration, retry, resume, reconciliation, idempotency
docs/               Configuration, runbook, testing, API references, commit narrative
```

## Documentation

- [Configuration guide](docs/configuration.md)
- [Execution runbook](docs/migration-runbook.md)
- [Testing and idempotency](docs/testing.md)
- [Live Kit checklist](docs/live-test-checklist.md)
- [Current API references](docs/reference-sources.md)
- [21-commit narrative](docs/commit-plan.md)
- [Security policy](SECURITY.md)

## Live status

All local and mocked verification is complete. No live Kit subscriber was
created by this repository build. Replace the five placeholders in
`fixtures/real-kit-test.template.csv` with tester-owned addresses in an ignored
file, obtain explicit account authorization, and follow the live checklist.

