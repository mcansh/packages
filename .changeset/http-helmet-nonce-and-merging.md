---
"@mcansh/http-helmet": minor
---

`createNonce()` now returns 16 random bytes encoded as Base64. Treat the result as an opaque string. Decoding it no longer yields a UUID.

Use `mergeHeaders.withOptions({ appendCsp: true }, ...sources)` to retain multiple enforced and report-only CSP policies. Default merging stays unchanged.

Mark `X-XSS-Protection` as deprecated and document `X-DNS-Prefetch-Control` as nonstandard. Both remain available.
