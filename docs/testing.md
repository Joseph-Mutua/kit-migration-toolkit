# Testing strategy

## Layer 1 — unit tests

CSV quoting, email/name/boolean/status/tag normalization, email validation,
subscriber consent validation, configurable mapping, restrictive merge rules,
analysis, masked previews, output shaping, and execute safety.

## Layer 2 — mocked integration tests

Kit authorization headers, subscriber/tag/field request shapes, cursor
pagination, 401 behavior, 429 `Retry-After`, exponential 5xx retry, batched
execution, partial failure capture, checkpoint ordering, fingerprint mismatch,
reconciliation intersection, and idempotent reruns.

```bash
npm test
npm run typecheck
npm run build
```

## Layer 3 — authorized live test

Use only tester-owned aliases. Capture the dry-run report, first execution,
second idempotency execution, Kit UI/API counts, field/tag samples, checkpoint,
failure log if any, and reconciliation JSON. A local/mock PASS is not a live
Kit PASS.

