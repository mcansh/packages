---
"@mcansh/url": patch
---

Keep `0`, `false`, and empty query values in `url` and `urlString`. Omit nullish entries independently, including those with encoded or repeated keys. The strings `"null"` and `"undefined"` are still omitted.

Encode credentials in `UrlBuilder` and accept domain, port, username, and password in any order. Deprecate `removeLeadingTrailingSlashes` while keeping it callable.
