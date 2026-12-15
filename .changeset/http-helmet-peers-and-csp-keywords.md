---
"@mcansh/http-helmet": patch
---

Drop the unused optional `react-dom` peer and the unused `source` field, and accept React 18 and newer with `>=18`. Document Permissions-Policy under its current name. Reject unquoted `strict-dynamic`, `unsafe-hashes`, `wasm-unsafe-eval`, and `report-sample` the same way as the other CSP keywords.
