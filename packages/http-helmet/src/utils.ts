import { removalHeaders } from "./removal-headers.js"

export function isQuoted(value: string): boolean {
  return /^".*"$/.test(value)
}

/** @inline */
type Algorithm = "sha256" | "sha384" | "sha512"

/** @inline */
type HashSource = `'${Algorithm}-${string}'`

/** @inline */
export type QuotedSource =
  | "'self'"
  | "'none'"
  | "'unsafe-inline'"
  | "'unsafe-eval'"
  | "'wasm-unsafe-eval'"
  | "'unsafe-hashes'"
  | `'nonce-${string}'`
  | "'strict-dynamic'"
  | "'report-sample'"
  | HashSource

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

export const reservedCSPKeywords = new Set(
  [
    SELF,
    NONE,
    UNSAFE_INLINE,
    UNSAFE_EVAL,
    WASM_UNSAFE_EVAL,
    UNSAFE_HASHES,
    STRICT_DYNAMIC,
    REPORT_SAMPLE,
  ].map((keyword) => keyword.slice(1, -1)),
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
 * import { createSecureHeaders, mergeHeaders } from "@mcansh/http-helmet"
 *
 * let security = createSecureHeaders({ "X-Frame-Options": "DENY" })
 * let headers = mergeHeaders(security, { "Cache-Control": "no-store" })
 * new Response("Private", { headers })
 * ```
 */
export function mergeHeaders(...sources: HeadersInit[]): Headers {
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
      } else if (lowerKey === "set-cookie") {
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
  let uuid = crypto.randomUUID()
  // SAFETY: This standard method is optional on older runtimes and checked before calling.
  let toBase64 = (
    Uint8Array.prototype as Uint8Array & { toBase64?: () => string }
  ).toBase64

  return toBase64 ? toBase64.call(new TextEncoder().encode(uuid)) : btoa(uuid)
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
