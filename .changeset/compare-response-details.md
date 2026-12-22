---
"@mcansh/vitest-response-matchers": patch
---

`toThrowResponse` awaits async functions and compares the thrown body when the expected value is a Response. `toMatchResponse` compares headers and body for a Response, and optional headers or text body on a plain object. A missing header is reported as not present.
