# @mcansh/http-helmet

## 1.0.0

### Major Changes

- e18c421: Require Node.js 22 or newer and update type-fest to v6. Header policy types that re-export type-fest helpers may change. Consumers of those declarations need TypeScript 6 or newer, `strict`, and `exactOptionalPropertyTypes`.

### Minor Changes

- 4e36f69: `createNonce()` now returns 16 random bytes encoded as Base64. Treat the result as an opaque string. Decoding it no longer yields a UUID.

  Use `mergeHeaders.withOptions({ appendCsp: true }, ...sources)` to retain multiple enforced and report-only CSP policies. Default merging stays unchanged.

  Mark `X-XSS-Protection` as deprecated and document `X-DNS-Prefetch-Control` as nonstandard. Both remain available.

- 4e36f69: Support ordered `Referrer-Policy` fallbacks and `noopener-allow-popups` for `Cross-Origin-Opener-Policy`.

  Add the experimental CSP `webrtc` directive and export `TRUSTED_TYPES_EVAL`, `UNSAFE_ALLOW_REDIRECTS`, `REPORT_SHA256`, `REPORT_SHA384`, `REPORT_SHA512`, and `UNSAFE_WEBTRANSPORT_HASHES`.

- 4e36f69: Add `Reporting-Endpoints` and report-only headers for opener, embedder and permissions policies. Use `reportTo` to associate each policy or feature with an endpoint.
- e18c421: Verify published package entry points on their minimum Node.js runtimes.

  Bundle change-case into http-helmet's ESM and CommonJS builds.

- 4e36f69: Make HSTS preload opt-in. The `true` shorthand keeps its 180-day lifetime and includes subdomains. Reject invalid `maxAge` values and duplicate Permissions-Policy features after normalizing their names.
- bd64fa1: Add `removeInsecureHeaders` to remove server-identifying response headers maintained by the OWASP Secure Headers Project.

### Patch Changes

- 4e36f69: Allow `createSecureHeaders` to send `Content-Security-Policy` and `Content-Security-Policy-Report-Only` together so callers can monitor a new policy while enforcing the current one.
- 4e36f69: Allow an empty `sandbox` array to emit a bare directive. Reject conflicting `'none'` sources, invalid Trusted Types settings and `reportTo` values that do not identify a single endpoint.

  Reject unquoted CSP source keywords regardless of capitalization.

- 4e36f69: Require quotes around `strict-dynamic`, `unsafe-hashes`, `wasm-unsafe-eval`, and `report-sample` in CSP source lists. Allow unquoted keyword names in reporting and Trusted Types directives. Reject duplicate camelCase and kebab-case directives even when the first value is `false`.
- 4e36f69: Remove the unused `react-dom` peer and `source` field. React remains optional with a simplified `>=18` range. Update the Permissions-Policy documentation.
- 4e36f69: Improve tree-shaking so bundlers can drop unused CSP validation code when importing individual helpers or keyword constants.
- 3d177ab: Remove the Node.js Buffer dependency from createNonce by using native Uint8Array Base64 encoding when available, with a btoa fallback for older runtimes.
- a713b08: Update the insecure response headers list from the OWASP Secure Headers Project.

## 0.13.2

### Patch Changes

- db6e852: explicitly handle case-insensitive Set-Cookie keys. may have already been fine, but added happy-dom to add a test for NonceProvider/useNonce and it popped up
- 16f4a4e: add `createPermissionsPolicy` to error message thrown when passing a non array input of permissions

## 0.13.1

### Patch Changes

- c79afa8: bump dependencies to latest versions
- 3826f9d: add license to both packages during build

## 0.13.0

### Minor Changes

- 0908d16: update react and react-dom peerDependencies to support react 18 and react 19

### Patch Changes

- 6e43ad1: allows shorthand for Strict-Transport-Policy header using `createStrictTransportSecurity` function and `createSecureHeaders` functions

  ```js
  import { createStrictTransportSecurity } from "@mcansh/http-helmet"

  let hsts = createStrictTransportSecurity({
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  })
  // => "max-age=31536000; includeSubDomains; preload"
  ```

- 2664239: bumped typefest to latest release
- 83767f3: add prequoted keyword exports (SELF, NONE, UNSAFE_EVAL, etc)

## 0.12.2

### Patch Changes

- 4105e69: add support for interest-cohort to permissions policy

## 0.12.1

### Patch Changes

- 81a7d9e: remove dependency on node:crypto using the crypto global instead

## 0.12.0

### Minor Changes

- af61382: move `createNonce` helper function to main import
  add `type` to imports where missing

### Patch Changes

- 4597846: dont allow mixing kebab-case and camelCase csp keys and make it so csp isnt required

## 0.11.1

### Patch Changes

- f0a2ee3: feat: only allow using kebab or camel case, not both

## 0.11.0

### Minor Changes

- 9b7cc24: feat: filter out falsy values from csp

  ```js
  createContentSecurityPolicy({
    "connect-src": [undefined, "'self'", undefined],
  })

  // => `"connect-src 'self'"`
  ```

### Patch Changes

- 9b7cc24: apply `upgrade-insecure-requests` when using kebab case to set it

  previously was only applying the `upgrade-insecure-requests` directive when using camelCase (upgradeInsecureRequests)

## 0.10.3

### Patch Changes

- c4b0b6a: allow using kebab case keys for csp

  ```js
  let secureHeaders = createSecureHeaders({
    "Content-Security-Policy": {
      "default-src": ["'self'"],
      "img-src": ["'self'", "data:"],
    },
  })
  ```

- 1cee380: allow setting Content-Security-Policy-Report-Only

  ```js
  let secureHeaders = createSecureHeaders({
    "Content-Security-Policy-Report-Only": {
      "default-src": ["'self'"],
      "img-src": ["'self'", "data:"],
    },
  })
  ```

## 0.10.2

### Patch Changes

- 8e1c380: bump dependencies to latest versions
- 6919888: add nonce generation, context provider, and hook for React and Remix apps

## 0.10.1

### Patch Changes

- ba87f33: add funding to package.json

## 0.10.0

### Minor Changes

- 7b0c887: re-export types/functions remove deprecated `strictTransportSecurity` in favor of renamed `createStrictTransportSecurity`
- 7d1d570: use Headers global instead of the implementation from `@remix-run/web-fetch`

### Patch Changes

- d439533: add mergeHeaders utility to merge your exisiting headers with the ones created by createdSecureHeaders
- 12329f8: bump dependencies to latest versions

## 0.9.0

### Minor Changes

- 0d92a95: stop publishing `@mcansh/remix-secure-headers`

## 0.8.2

### Patch Changes

- b9372b6: chore: add support for more headers, add check to ensure we set them

  may or may not have not actually been setting COEP, COOP, CORP, X-Content-Type-Options, X-DNS-Prefetch-Control headers 😬

## 0.8.1

### Patch Changes

- 7d28c52: rename repo, publish with provenance

  rename github repo, add repository property to package's package.json

  publish with npm provenance

  update example in README

## 0.8.0

### Minor Changes

- 095ff81: rename package as it's for more than just remix

### Patch Changes

- aea04b9: chore(deps): bump to latest
