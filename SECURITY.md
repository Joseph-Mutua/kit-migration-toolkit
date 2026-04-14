# Security policy

## Sensitive data

- Never commit `KIT_API_KEY`, `.env`, production exports, reports, checkpoints,
  raw API responses, or screenshots containing subscriber data.
- Use an authorized password manager or interactive account access. Rotate any
  credential that appears in logs, chat, shell history, or Git.
- Run real migrations from encrypted, access-controlled storage and delete
  working copies according to the client retention agreement.

## Safe reporting

Preview output masks email local parts. JSON/CSV/NDJSON execution reports can
contain real identities and belong in the ignored `reports/` directory or the
client's secured evidence store—not a public issue or repository.

## Vulnerability reporting

Do not open a public issue containing an API key or real subscriber record.
Contact the repository owner privately with a minimal reproduction using
reserved domains.

