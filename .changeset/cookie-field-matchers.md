---
"@mcansh/vitest-response-matchers": patch
---

`toHaveCookie` takes a cookie object or a `Set-Cookie` string. Both cookie matchers compare only the fields a caller lists, so omitting `value` checks that the name is present.
