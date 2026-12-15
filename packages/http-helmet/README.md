# HTTP Helmet

easily add CSP and other security headers to your web application.

## Install

```sh
# npm
npm i @mcansh/http-helmet
```

## Usage

basic example using [`@mjackson/node-fetch-server`](https://github.com/mjackson/remix-the-web/tree/main/packages/node-fetch-server)

```js
import * as http from "node:http";
import { createRequestListener } from "@mjackson/node-fetch-server";
import { createNonce, createSecureHeaders } from "@mcansh/http-helmet";

let html = String.raw;

let handler = (request) => {
  let nonce = createNonce();
  let headers = createSecureHeaders({
    "Content-Security-Policy": {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", `'nonce-${nonce}'`],
    },
  });

  headers.append("content-type", "text/html");

  return new Response(
    html`
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
          <title>Hello World</title>
        </head>
        <body>
          <h1>Hello World</h1>

          <script nonce="${nonce}">
            console.log("nonce configured");
          </script>

          <script>
            alert("nonce not configured");
          </script>
        </body>
      </html>
    `,
    { headers },
  );
};

let server = http.createServer(createRequestListener(handler));

server.listen(3000);

console.log("✅ app ready: http://localhost:3000");
```

## Enforce one policy and monitor another

Send both headers to test a stricter policy while keeping the current policy in
force. Map each `reportTo` name in `Reporting-Endpoints` to an absolute HTTPS
URL or a same-origin path starting with a single `/`. For local testing, serve
the page over HTTPS with a certificate your browser trusts and accept POST
requests at `/csp-reports` on the same origin.

```js
import { createSecureHeaders, NONE, SELF } from "@mcansh/http-helmet";

const headers = createSecureHeaders({
  "Reporting-Endpoints": { csp: "/csp-reports" },
  "Content-Security-Policy": { defaultSrc: [SELF] },
  "Content-Security-Policy-Report-Only": {
    defaultSrc: [SELF],
    objectSrc: [NONE],
    reportTo: ["csp"],
  },
});
```

Opener, embedder, and permissions policies also support separate report-only
headers. Use `value` for a cross-origin policy and `allowlist` for a permission.
Plain strings and permission arrays still work without reporting parameters.

```js
import { createSecureHeaders } from "@mcansh/http-helmet";

const headers = createSecureHeaders({
  "Reporting-Endpoints": { isolation: "/reports" },
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Cross-Origin-Opener-Policy-Report-Only": {
    value: "same-origin",
    reportTo: "isolation",
  },
  "Cross-Origin-Embedder-Policy-Report-Only": {
    value: "require-corp",
    reportTo: "isolation",
  },
  "Permissions-Policy-Report-Only": {
    camera: { allowlist: [], reportTo: "isolation" },
  },
  "Referrer-Policy": ["no-referrer", "strict-origin-when-cross-origin"],
});
```

List referrer policies in fallback order, with the preferred policy last.
Browser support for individual policies and reporting varies.

## CSP keywords

Use the exported constants for quoted source keywords. Reporting endpoints,
report URIs, and Trusted Types policy names can use the same words without quotes.

```js
import { createContentSecurityPolicy, SELF } from "@mcansh/http-helmet";

createContentSecurityPolicy({
  defaultSrc: [SELF],
  reportTo: ["report-sample"],
  trustedTypes: ["strict-dynamic"],
});
// default-src 'self'; report-to report-sample; trusted-types strict-dynamic
```

You can mix camelCase and kebab-case across directives. Specify each directive
only once, even when `upgradeInsecureRequests` is `false`.

Use `NONE` alone in a source list. Set `sandbox: []` for a bare sandbox directive.
Use one endpoint name in `reportTo` and the quoted keyword in
`requireTrustedTypesFor: ["'script'"]`. The `trustedTypes` array accepts policy
names, `*`, `"'allow-duplicates'"`, or `NONE` alone.

The package can serialize experimental CSP features from the
[CSP Level 3 draft](https://www.w3.org/TR/CSP3/). Check browser support before
relying on `webrtc: ["'block'"]` or `webrtc: ["'allow'"]`. Additional keyword
exports include `TRUSTED_TYPES_EVAL`, `UNSAFE_ALLOW_REDIRECTS`, `REPORT_SHA256`,
`REPORT_SHA384`, `REPORT_SHA512`, and `UNSAFE_WEBTRANSPORT_HASHES`.

## Merge policies

By default `mergeHeaders` keeps the last value for each header except
`Set-Cookie`. To keep all enforced and report-only policies, pass
`appendCsp: true`. The browser applies each enforced policy independently.

```js
import { mergeHeaders } from "@mcansh/http-helmet";

const headers = mergeHeaders.withOptions(
  { appendCsp: true },
  { "Content-Security-Policy": "default-src 'self'" },
  { "Content-Security-Policy": "object-src 'none'" },
);
```

## Upgrading from 0.13

- `"Strict-Transport-Security": true` sets a 180-day lifetime and includes
  subdomains. It no longer requests preload. For explicit preload, use
  `{ maxAge: 31536000, includeSubDomains: true, preload: true }` after reviewing
  the [preload requirements](https://hstspreload.org/). Use a nonnegative safe
  integer for `maxAge` in seconds.
- Use one spelling per Permissions-Policy feature. For example, specifying
  both `displayCapture` and `display-capture` throws.
- `createNonce()` now encodes 16 random bytes as Base64. Treat the result as an
  opaque string. Generate it once per response and reuse it for that response's
  CSP and script elements.
- `X-XSS-Protection` is deprecated and `X-DNS-Prefetch-Control` is nonstandard.
  Both remain available for compatibility.

## Remove Insecure Headers

`removeInsecureHeaders` returns a copy of a `Headers` object with every
server-identifying, framework, and diagnostic header in the [OWASP Secure
Headers Project](https://owasp.org/www-project-secure-headers/) list removed,
leaving the original untouched.

```js
import { removeInsecureHeaders } from "@mcansh/http-helmet";

let responseHeaders = new Headers({
  Server: "example",
  "Content-Type": "text/html; charset=utf-8",
});

let headers = removeInsecureHeaders(responseHeaders);
```

This is opt-in, so existing behavior is unchanged. Every entry in the list is
removed — there's no per-header allowlist — so don't use it if your app relies
on a removed header like `X-B3-*` or `X-Datadog-*` for observability.
