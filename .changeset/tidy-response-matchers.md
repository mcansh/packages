---
"@mcansh/vitest-response-matchers": patch
---

Fix JSON body comparisons to use deep equality and support primitive values, preserve cookie expiration dates, normalize expected cookies, and require an exact cookie list in strict mode. Cookie matcher failures now diff the same normalized values used for comparison. Distinguish absent and empty text bodies, preserve published matcher declarations, correct asynchronous matcher types, and document awaited body assertions.
