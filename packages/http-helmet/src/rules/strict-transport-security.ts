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
    options = { maxAge: 15552000, includeSubDomains: true, preload: true }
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
