/**
 * @example
 * ```ts
 * import { createSecureHeaders, type StrictTransportSecurity } from "@mcansh/http-helmet"
 *
 * let policy: StrictTransportSecurity = { maxAge: 86400 }
 * createSecureHeaders({ "Strict-Transport-Security": policy })
 * ```
 */
export type StrictTransportSecurity = {
  maxAge: number
  includeSubDomains?: boolean
  preload?: boolean
}

/**
 * @example
 * ```ts
 * import { createStrictTransportSecurity } from "@mcansh/http-helmet"
 *
 * createStrictTransportSecurity({ maxAge: 31536000, includeSubDomains: true })
 * // "max-age=31536000; includeSubDomains"
 * ```
 */
export function createStrictTransportSecurity(
  options: StrictTransportSecurity,
): string
export function createStrictTransportSecurity(options: true): string
export function createStrictTransportSecurity(
  options: StrictTransportSecurity | true,
): string
export function createStrictTransportSecurity(
  options: StrictTransportSecurity | true,
): string {
  if (options === true) {
    options = { maxAge: 15552000, includeSubDomains: true }
  }

  if (!Number.isSafeInteger(options.maxAge) || options.maxAge < 0) {
    throw new RangeError(
      "HSTS maxAge must be a nonnegative safe integer in seconds.",
    )
  }

  let header = `max-age=${options.maxAge}`

  if (options.includeSubDomains) {
    header += "; includeSubDomains"
  }

  if (options.preload) {
    header += "; preload"
  }

  return header
}
