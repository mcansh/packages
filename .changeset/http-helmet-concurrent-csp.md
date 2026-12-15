---
"@mcansh/http-helmet": patch
---

Allow `createSecureHeaders` to send `Content-Security-Policy` and `Content-Security-Policy-Report-Only` together so callers can monitor a new policy while enforcing the current one.
