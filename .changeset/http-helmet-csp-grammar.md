---
"@mcansh/http-helmet": patch
---

Allow an empty `sandbox` array to emit a bare directive. Reject conflicting `'none'` sources, invalid Trusted Types settings and `reportTo` values that do not identify a single endpoint.

Reject unquoted CSP source keywords regardless of capitalization.
