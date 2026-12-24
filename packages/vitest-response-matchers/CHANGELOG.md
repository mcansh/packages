# @mcansh/vitest-response-matchers

## 0.2.0

### Minor Changes

- e18c421: Verify published package entry points on their minimum Node.js runtimes.

  Broaden JSON assertions to accept primitives while retaining interface and readonly object payloads, and retain failure details when a callback does not throw a Response. The Vitest peer stays on 3.

### Patch Changes

- c18431b: `toThrowResponse` awaits async functions and compares the thrown body when the expected value is a Response. `toMatchResponse` compares headers and body for a Response, and optional headers or text body on a plain object. A missing header is reported as not present.
- c18431b: `toHaveCookie` takes a cookie object or a `Set-Cookie` string. Both cookie matchers compare only the fields a caller lists, so omitting `value` checks that the name is present.
- bebbc99: Drop the stale packageManager pin and the unused imports map.
- c18431b: Cookie parsing uses `@remix-run/headers`.
- c18431b: Fix JSON body comparisons to use deep equality and support primitive values, preserve cookie expiration dates, normalize expected cookies, and require an exact cookie list in strict mode. Cookie matcher failures now diff the same normalized values used for comparison. Distinguish absent and empty text bodies, preserve published matcher declarations, correct asynchronous matcher types, and document awaited body assertions.

## 0.1.0

### Minor Changes

- 63750c9: add vitest response matchers package

  initial set of matchers is the following
  - `toHaveBody` - check that a Response has a body attatched to it
  - `toHaveCookies` - check that a Response has any cookies, specified cookies, or a perfect match
  - `toHaveHeader` - check that a Response has a specific header (and value)
  - `toHaveJsonBody` - check that a Response's body matches the expected json
  - `toHaveStatus` - check that a Response's status matches
  - `toHaveStatusText` - check that a Response's statusText matches
  - `toHaveStrictStatusText` - a stricter version of the above that uses `node:http` to look up the status text
  - `toHaveTextBody` - check that a Response's body matches the expected text
  - `toMatchResponse` - check that a complete Response matches
  - `toThrowResponse` - check that a function throws a Response
