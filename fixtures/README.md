# Fixtures

`legacy-subscribers.csv` is a 25-row, reserved-domain Mailchimp-style export
containing status aliases, tag casing, duplicate identities, an invalid email,
missing consent, bounces, an unsubscribe conflict, and five custom fields.

Expected analysis:

| Metric | Count |
| --- | ---: |
| Source rows | 25 |
| Structurally valid rows | 23 |
| Invalid rows | 2 |
| Duplicate rows merged | 2 |
| Unique valid identities | 21 |
| Ready for migration | 15 |
| Suppressed | 6 |

All `example.test` addresses are offline fixtures and must never be uploaded to
Kit. Copy `real-kit-test.template.csv` to an ignored path and replace all five
placeholders with addresses you control before an authorized live test.

