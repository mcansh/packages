---
"@mcansh/http-helmet": patch
---

Require quotes around `strict-dynamic`, `unsafe-hashes`, `wasm-unsafe-eval`, and `report-sample` in CSP source lists. Allow unquoted keyword names in reporting and Trusted Types directives. Reject duplicate camelCase and kebab-case directives even when the first value is `false`.
