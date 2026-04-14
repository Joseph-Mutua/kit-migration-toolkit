# Configuration guide

Configuration is JSON validated by Zod before the source file is processed.

```json
{
  "sourceName": "Mailchimp",
  "delimiter": ",",
  "tagDelimiter": ",",
  "columns": {
    "email": "EMAIL",
    "firstName": "FNAME",
    "status": "STATUS",
    "tags": "TAGS",
    "updatedAt": "LAST_CHANGED",
    "consentAt": "CONSENT_AT",
    "consentSource": "CONSENT_SOURCE",
    "fields": {
      "company": "COMPANY",
      "role": "ROLE"
    }
  },
  "statusAliases": {
    "active": "subscribed",
    "cancelled": "unsubscribed",
    "bounced": "cleaned"
  },
  "tagMap": {
    "AI Guide": "source-ai-guide"
  },
  "includeUnmappedTags": false,
  "migrationTag": "migration-mailchimp-2026-08"
}
```

## Decisions

- `email` and `status` source columns are required.
- Consent timestamp/source become required for subscribed rows only when their
  columns are configured. This allows limited exports but makes the missing
  evidence visible as a deliberate configuration choice.
- `fields` maps destination Kit keys to source headers.
- Status alias values must resolve to `subscribed`, `unsubscribed`, `cleaned`,
  or `complained`.
- Tag comparisons are normalized; destination tags use lowercase kebab-case.
- Unknown tags can be retained or dropped. For a controlled migration, set
  `includeUnmappedTags` to false and approve the complete `tagMap`.
- A unique migration tag is required for trustworthy live reconciliation.

Do not edit a config between a failed execution and `--resume`; its SHA-256
fingerprint must match the checkpoint. Use a new migration ID after an approved
mapping change.

