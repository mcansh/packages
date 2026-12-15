---
"@mcansh/url": minor
---

Add `omitEmptyValues` to `url`, `urlString`, and `UrlBuilder`. It defaults to `true`. Pass `{ omitEmptyValues: false }` to keep bare flags and empty strings, including when upgrading from the previous builder behavior.

Keep `0` and `false` in `url` and `urlString`. Omit nullish entries independently, including those with encoded or repeated keys. The strings `"null"` and `"undefined"` are still omitted.

Encode credentials in `UrlBuilder` and accept domain, port, username, and password in any order. Deprecate `removeLeadingTrailingSlashes` while keeping it callable.

Improve tree-shaking so bundlers can remove unused template tags and their parsing logic when you import only `UrlBuilder`.
