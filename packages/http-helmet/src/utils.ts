import { removalHeaders } from "./removal-headers.js"

/** @inline */
type Algorithm = "sha256" | "sha384" | "sha512"

/** @inline */
type HashSource = `'${Algorithm}-${string}'`

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, SELF } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ defaultSrc: [SELF] })
 * // "default-src 'self'"
 * ```
 */
export const SELF = "'self'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, NONE } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ objectSrc: [NONE] })
 * // "object-src 'none'"
 * ```
 */
export const NONE = "'none'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, UNSAFE_INLINE } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ styleSrc: [UNSAFE_INLINE] })
 * // "style-src 'unsafe-inline'"
 * ```
 */
export const UNSAFE_INLINE = "'unsafe-inline'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, UNSAFE_EVAL } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [UNSAFE_EVAL] })
 * // "script-src 'unsafe-eval'"
 * ```
 */
export const UNSAFE_EVAL = "'unsafe-eval'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, WASM_UNSAFE_EVAL } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [WASM_UNSAFE_EVAL] })
 * // "script-src 'wasm-unsafe-eval'"
 * ```
 */
export const WASM_UNSAFE_EVAL = "'wasm-unsafe-eval'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, HASH, UNSAFE_HASHES } from "@mcansh/http-helmet"
 *
 * export function handlerPolicy(digest: string) {
 *   return createContentSecurityPolicy({
 *     scriptSrcAttr: [UNSAFE_HASHES, HASH("sha256", digest)],
 *   })
 * }
 * ```
 */
export const UNSAFE_HASHES = "'unsafe-hashes'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, createNonce, NONCE, STRICT_DYNAMIC } from "@mcansh/http-helmet"
 *
 * let nonce = createNonce()
 * createContentSecurityPolicy({ scriptSrc: [NONCE(nonce), STRICT_DYNAMIC] })
 * ```
 */
export const STRICT_DYNAMIC = "'strict-dynamic'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, REPORT_SAMPLE, SELF } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({
 *   scriptSrc: [SELF, REPORT_SAMPLE],
 *   reportUri: ["/csp-reports"],
 * })
 * ```
 */
export const REPORT_SAMPLE = "'report-sample'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, TRUSTED_TYPES_EVAL } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [TRUSTED_TYPES_EVAL] })
 * // "script-src 'trusted-types-eval'"
 * ```
 */
export const TRUSTED_TYPES_EVAL = "'trusted-types-eval'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, UNSAFE_ALLOW_REDIRECTS } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [UNSAFE_ALLOW_REDIRECTS] })
 * // "script-src 'unsafe-allow-redirects'"
 * ```
 */
export const UNSAFE_ALLOW_REDIRECTS = "'unsafe-allow-redirects'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, REPORT_SHA256 } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [REPORT_SHA256] })
 * // "script-src 'report-sha256'"
 * ```
 */
export const REPORT_SHA256 = "'report-sha256'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, REPORT_SHA384 } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [REPORT_SHA384] })
 * // "script-src 'report-sha384'"
 * ```
 */
export const REPORT_SHA384 = "'report-sha384'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, REPORT_SHA512 } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [REPORT_SHA512] })
 * // "script-src 'report-sha512'"
 * ```
 */
export const REPORT_SHA512 = "'report-sha512'" as const

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, UNSAFE_WEBTRANSPORT_HASHES } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ scriptSrc: [UNSAFE_WEBTRANSPORT_HASHES] })
 * // "script-src 'unsafe-webtransport-hashes'"
 * ```
 */
export const UNSAFE_WEBTRANSPORT_HASHES =
  "'unsafe-webtransport-hashes'" as const

const quotedKeywords = [
  SELF,
  NONE,
  UNSAFE_INLINE,
  UNSAFE_EVAL,
  WASM_UNSAFE_EVAL,
  UNSAFE_HASHES,
  STRICT_DYNAMIC,
  REPORT_SAMPLE,
  TRUSTED_TYPES_EVAL,
  UNSAFE_ALLOW_REDIRECTS,
  REPORT_SHA256,
  REPORT_SHA384,
  REPORT_SHA512,
  UNSAFE_WEBTRANSPORT_HASHES,
] as const

/** @inline */
export type QuotedSource =
  | (typeof quotedKeywords)[number]
  | ReturnType<typeof NONCE>
  | HashSource

export const reservedCSPKeywords: ReadonlySet<string> = /* @__PURE__ */ new Set(
  /* @__PURE__ */ quotedKeywords.map((keyword) => keyword.slice(1, -1)),
)

/**
 * @example
 * ```ts
 * import { createNonce, createSecureHeaders, NONCE } from "@mcansh/http-helmet"
 *
 * let nonce = createNonce()
 * createSecureHeaders({
 *   "Content-Security-Policy": { scriptSrc: [NONCE(nonce)] },
 * })
 * ```
 */
export function NONCE(nonce: string): `'nonce-${string}'` {
  return `'nonce-${nonce}'`
}

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, HASH } from "@mcansh/http-helmet"
 *
 * export function scriptPolicy(base64Digest: string) {
 *   return createContentSecurityPolicy({
 *     scriptSrc: [HASH("sha256", base64Digest)],
 *   })
 * }
 * ```
 */
export function HASH(algorithm: Algorithm, hash: string): HashSource {
  return `'${algorithm}-${hash}'`
}

function isObject(value: HeadersInit) {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Validate JavaScript callers before constructing Headers.
  return value !== null && typeof value === "object"
}

/**
 * @example
 * ```ts
 * import { mergeHeaders, type MergeHeadersOptions } from "@mcansh/http-helmet"
 *
 * let options: MergeHeadersOptions = { appendCsp: true }
 * mergeHeaders.withOptions(
 *   options,
 *   { "Content-Security-Policy": "default-src 'self'" },
 *   { "Content-Security-Policy": "object-src 'none'" },
 * )
 * ```
 */
export type MergeHeadersOptions = {
  /** Preserve each enforced and report-only CSP instead of replacing earlier policies. */
  appendCsp?: boolean
}

/**
 * @example
 * ```ts
 * import { createSecureHeaders, mergeHeaders } from "@mcansh/http-helmet"
 *
 * let security = createSecureHeaders({ "X-Frame-Options": "DENY" })
 * let headers = mergeHeaders(security, { "Cache-Control": "no-store" })
 * mergeHeaders.withOptions(
 *   { appendCsp: true },
 *   { "Content-Security-Policy": "default-src 'self'" },
 *   { "Content-Security-Policy": "object-src 'none'" },
 * )
 * new Response("Private", { headers })
 * ```
 */
export const mergeHeaders = /* @__PURE__ */ Object.assign(
  (...sources: HeadersInit[]) => mergeHeadersWithOptions({}, ...sources),
  { withOptions: mergeHeadersWithOptions },
)

function mergeHeadersWithOptions(
  { appendCsp }: MergeHeadersOptions,
  ...sources: HeadersInit[]
): Headers {
  let result = new Headers()

  for (let source of sources) {
    if (!isObject(source)) {
      throw new TypeError("All arguments must be of type object")
    }

    let headers = new Headers(source)

    for (let [key, value] of headers.entries()) {
      let lowerKey = key.toLowerCase()
      if (value === undefined || value === "undefined") {
        result.delete(key)
      } else if (
        lowerKey === "set-cookie" ||
        (appendCsp &&
          (lowerKey === "content-security-policy" ||
            lowerKey === "content-security-policy-report-only"))
      ) {
        result.append(key, value)
      } else {
        result.set(key, value)
      }
    }
  }

  return new Headers(result)
}

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, createNonce, NONCE } from "@mcansh/http-helmet"
 *
 * export function page() {
 *   let nonce = createNonce()
 *   let policy = createContentSecurityPolicy({ scriptSrc: [NONCE(nonce)] })
 *   return new Response(`<script nonce="${nonce}" src="/app.js"></script>`, {
 *     headers: { "Content-Type": "text/html", "Content-Security-Policy": policy },
 *   })
 * }
 * ```
 */
export function createNonce(): string {
  let bytes = crypto.getRandomValues(new Uint8Array(16))
  // SAFETY: This standard method is optional on older runtimes and checked before calling.
  let toBase64 = (
    Uint8Array.prototype as Uint8Array & { toBase64?: () => string }
  ).toBase64

  return toBase64 ? toBase64.call(bytes) : btoa(String.fromCharCode(...bytes))
}

/**
 * @example
 * ```ts
 * import { removeInsecureHeaders } from "@mcansh/http-helmet"
 *
 * let headers = removeInsecureHeaders({
 *   Server: "example",
 *   "Content-Type": "text/plain",
 * })
 * headers.has("Server") // false
 * headers.get("Content-Type") // "text/plain"
 * ```
 */
export function removeInsecureHeaders(responseHeaders: HeadersInit): Headers {
  let headers = new Headers(responseHeaders)

  for (let key of removalHeaders) {
    headers.delete(key)
  }

  return headers
}
