import type { PublicContentSecurityPolicy } from "./rules/content-security-policy.js";
import { createContentSecurityPolicy } from "./rules/content-security-policy.js";
import type { PermissionsPolicy } from "./rules/permissions.js";
import { createPermissionsPolicy } from "./rules/permissions.js";
import {
  type ReportablePolicy,
  type ReportingEndpoints,
  serializeCrossOriginPolicy,
  serializeReportingEndpoints,
} from "./rules/reporting.js";
import type { StrictTransportSecurity } from "./rules/strict-transport-security.js";
import { createStrictTransportSecurity } from "./rules/strict-transport-security.js";
export type { ReportingEndpoints } from "./rules/reporting.js";

export { createContentSecurityPolicy } from "./rules/content-security-policy.js";
export { createPermissionsPolicy } from "./rules/permissions.js";
export type { PermissionsPolicy } from "./rules/permissions.js";
export { createStrictTransportSecurity } from "./rules/strict-transport-security.js";
export type { StrictTransportSecurity } from "./rules/strict-transport-security.js";
export type { PublicContentSecurityPolicy as ContentSecurityPolicy };

export type FrameOptions = "DENY" | "SAMEORIGIN";
export type ReferrerPolicy =
  | "no-referrer"
  | "no-referrer-when-downgrade"
  | "origin"
  | "origin-when-cross-origin"
  | "same-origin"
  | "strict-origin"
  | "strict-origin-when-cross-origin"
  | "unsafe-url";
export type DNSPrefetchControl = "on" | "off";
export type ContentTypeOptions = "nosniff";
export type CrossOriginOpenerPolicy =
  | "unsafe-none"
  | "noopener-allow-popups"
  | "same-origin-allow-popups"
  | "same-origin";
export type CrossOriginEmbedderPolicy =
  | "unsafe-none"
  | "require-corp"
  | "credentialless";
export type XSSProtection = "0" | "1" | "1; mode=block" | `1; report=${string}`;

export type CreateSecureHeaders = {
  /** Named URLs for browser reports. */
  "Reporting-Endpoints"?: ReportingEndpoints;

  /**
   * Policy the browser enforces. Can accompany a separate report-only policy.
   * @see https://www.w3.org/TR/CSP3/#csp-header
   */
  "Content-Security-Policy"?: PublicContentSecurityPolicy;

  /**
   * Policy the browser monitors independently of any enforced policy.
   * @see https://www.w3.org/TR/CSP3/#cspro-header
   */
  "Content-Security-Policy-Report-Only"?: PublicContentSecurityPolicy;

  /**
   * The X-Frame-Options HTTP response header can be used to indicate whether or not a browser should be allowed to render a page in a `<frame>`, `<iframe>`, `<embed>` or `<object>`. Sites can use this to avoid click-jacking attacks, by ensuring that their content is not embedded into other sites.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options
   */
  "X-Frame-Options"?: FrameOptions;

  /**
   * Permissions-Policy allows or denies browser features in its own frame and in nested iframes.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy
   */
  "Permissions-Policy"?: PermissionsPolicy;
  "Permissions-Policy-Report-Only"?: PermissionsPolicy;

  /**
   * The Referrer-Policy HTTP header controls how much referrer information (sent with the Referer header) should be included with requests. Aside from the HTTP header, you can set this policy in HTML.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy
   */
  "Referrer-Policy"?: ReferrerPolicy | readonly ReferrerPolicy[];

  /**
   * HTTP Strict-Transport-Security response header (often abbreviated as HSTS) informs browsers that the site should only be accessed using HTTPS, and that any future attempts to access it using HTTP should automatically be converted to HTTPS.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security
   */
  "Strict-Transport-Security"?: StrictTransportSecurity | true;

  /**
   * Nonstandard. The X-DNS-Prefetch-Control HTTP response header controls DNS prefetching, a feature by which browsers proactively perform domain name resolution on both links that the user may choose to follow as well as URLs for items referenced by the document, including images, CSS, JavaScript, and so forth.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-DNS-Prefetch-Control
   */
  "X-DNS-Prefetch-Control"?: DNSPrefetchControl;

  /**
   * The X-Content-Type-Options response HTTP header is a marker used by the server to indicate that the MIME types advertised in the Content-Type headers should be followed and not be changed. The header allows you to avoid MIME type sniffing by saying that the MIME types are deliberately configured.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options
   */
  "X-Content-Type-Options"?: ContentTypeOptions;

  /**
   * The HTTP Cross-Origin-Opener-Policy (COOP) response header allows you to ensure a top-level document does not share a browsing context group with cross-origin documents.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy
   */
  "Cross-Origin-Opener-Policy"?: ReportablePolicy<CrossOriginOpenerPolicy>;
  "Cross-Origin-Opener-Policy-Report-Only"?: ReportablePolicy<CrossOriginOpenerPolicy>;

  /**
   * @deprecated Legacy browser filter. Prefer Content-Security-Policy.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-XSS-Protection
   */
  "X-XSS-Protection"?: XSSProtection;

  /**
   * The HTTP Cross-Origin-Embedder-Policy (COEP) response header configures embedding cross-origin resources into the document.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy
   */
  "Cross-Origin-Embedder-Policy"?: ReportablePolicy<CrossOriginEmbedderPolicy>;
  "Cross-Origin-Embedder-Policy-Report-Only"?: ReportablePolicy<CrossOriginEmbedderPolicy>;

  /**
   * Cross-Origin Resource Policy is a policy set by the Cross-Origin-Resource-Policy HTTP header that lets websites and applications opt in to protection against certain requests from other origins (such as those issued with elements like <script> and <img>), to mitigate speculative side-channel attacks, like Spectre, as well as Cross-Site Script Inclusion attacks.
   * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/Cross-Origin_Resource_Policy_(CORP)
   */
  "Cross-Origin-Resource-Policy"?: "same-site" | "same-origin" | "cross-origin";
};

export function createSecureHeaders(options: CreateSecureHeaders) {
  const headers = new Headers();

  if (options["Reporting-Endpoints"]) {
    headers.set(
      "Reporting-Endpoints",
      serializeReportingEndpoints(options["Reporting-Endpoints"]),
    );
  }

  for (const key of [
    "Content-Security-Policy",
    "Content-Security-Policy-Report-Only",
  ] as const) {
    const policy = options[key];
    if (policy) headers.set(key, createContentSecurityPolicy(policy));
  }

  for (const key of [
    "Permissions-Policy",
    "Permissions-Policy-Report-Only",
  ] as const) {
    const policy = options[key];
    if (policy) headers.set(key, createPermissionsPolicy(policy));
  }

  for (const key of [
    "Cross-Origin-Embedder-Policy",
    "Cross-Origin-Embedder-Policy-Report-Only",
    "Cross-Origin-Opener-Policy",
    "Cross-Origin-Opener-Policy-Report-Only",
  ] as const) {
    const policy = options[key];
    if (policy) headers.set(key, serializeCrossOriginPolicy(policy));
  }

  if (options["Strict-Transport-Security"]) {
    headers.set(
      "Strict-Transport-Security",
      createStrictTransportSecurity(options["Strict-Transport-Security"]),
    );
  }

  const referrer = options["Referrer-Policy"];
  if (referrer) {
    if (!referrer.length)
      throw new Error("Referrer-Policy requires at least one policy.");
    headers.set(
      "Referrer-Policy",
      typeof referrer === "string" ? referrer : referrer.join(", "),
    );
  }

  for (const key of [
    "X-Frame-Options",
    "X-XSS-Protection",
    "Cross-Origin-Resource-Policy",
    "X-Content-Type-Options",
    "X-DNS-Prefetch-Control",
  ] as const) {
    const value = options[key];
    if (value) headers.set(key, value);
  }

  for (const key of Object.keys(options)) {
    if (!headers.has(key)) {
      throw new Error(`createSecureHeaders: ${key} was not set`);
    }
  }

  return headers;
}
