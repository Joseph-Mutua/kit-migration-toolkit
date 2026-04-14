# Execution runbook

## 1. Preflight

1. Confirm client authorization, Kit account, plan, source export timestamp,
   migration owner, approver, change window, and rollback contact.
2. Store the production CSV outside Git and hash it.
3. Review source status vocabulary, consent evidence, field headers, tags, and
   expected counts. Create or update a config preset.
4. Run `validate`, `preview`, and `migrate --dry-run`.
5. Review rejected and suppressed records; never repair an email by guessing or
   turn a suppression into a subscription.
6. Confirm automations/sequences are isolated and the unique migration tag is
   not a behavior trigger.

## 2. Controlled cohort

1. Copy the real-Kit template to an ignored file.
2. Replace placeholders with 5–15 tester-owned aliases.
3. Set `KIT_API_KEY` locally; leave the official `KIT_BASE_URL` unchanged.
4. Execute with batch size 5 and concurrency 1.
5. Inspect each profile in Kit and run reconciliation.
6. Execute the same cohort again without `--resume`; verify logical subscriber
   and tag counts stay unchanged.

## 3. Production batches

- Start conservatively (`--batch-size 25 --concurrency 2`). API-key auth is
  currently limited to 120 requests per rolling 60 seconds; one subscriber can
  require one upsert plus several tag requests.
- The client respects `Retry-After` and otherwise backs off exponentially for
  429/5xx responses. It does not retry authentication or validation errors.
- Observe reports and Kit counts after each controlled stage. Stop on an
  unexplained variance, consent issue, repeated 422, authentication failure, or
  abnormal rate/server failure.
- If the process stops, preserve reports/state and use `--resume` only with the
  exact same source, config, and migration ID.

## 4. Reconciliation and acceptance

- Run `reconcile <migration-id>` against the execution report.
- Require zero subscriber variance on the migration tag.
- Require zero variance for each expected tag within that cohort.
- Inspect custom fields on a risk-based sample and every failed record.
- Resolve and retry failure-log entries under a new evidence checkpoint.
- Preserve redacted evidence and obtain creator sign-off.

## Rollback

This CLI does not perform bulk destructive rollback. Pause downstream
automations, stop execution, isolate the cohort by migration tag, preserve IDs
and reports, and make corrective changes with the account owner. Do not delete
subscriber history or remove consent evidence merely to make counts match.

