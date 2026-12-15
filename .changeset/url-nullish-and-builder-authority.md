---
"@mcansh/url": patch
---

Keep `0`, `false`, and empty query values in `url` and `urlString`, and only omit null or undefined. `UrlBuilder` stores username, password, and port separately so call order no longer corrupts the host, and `removeLeadingTrailingSlashes` is no longer a public method.
