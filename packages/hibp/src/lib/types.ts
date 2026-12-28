import type { Err, Ok, Result } from "better-result"
import { TaggedError } from "better-result"

/**
 * @example
 * ```ts
 * import { pwnedPassword } from "@mcansh/hibp"
 *
 * let result = await pwnedPassword(password)
 * if (result.isErr()) {
 *   let error = result.error
 *   // error.reason is invalid-input, http, invalid-response, cancelled, timeout, or unavailable.
 * }
 * ```
 */
export class HibpError extends TaggedError("HibpError")<{
  reason:
    | "invalid-input"
    | "http"
    | "invalid-response"
    | "cancelled"
    | "timeout"
    | "unavailable"
  message: string
  status?: number
}> {}

/**
 * @example
 * ```ts
 * import { pwnedPassword } from "@mcansh/hibp"
 *
 * let controller = new AbortController()
 * let result = await pwnedPassword(password, {
 *   timeoutMs: 2000,
 *   signal: controller.signal,
 * })
 * ```
 */
export interface PwnedPasswordOptions {
  /** Cancel the lookup. */
  signal?: AbortSignal
  /** Timeout for the request and response body, in milliseconds. Default: 5000. */
  timeoutMs?: number
  /** Optional transport for testing or a trusted proxy. Receives only the prefix. */
  fetch?: typeof globalThis.fetch
}

export function assertErr<T, E>(
  result: Result<T, E>,
): asserts result is Err<T, E> {
  if (result.isOk()) {
    throw new Error("expected result to be an error")
  }
}

export function assertOk<T, E>(
  result: Result<T, E>,
): asserts result is Ok<T, E> {
  if (result.isErr()) {
    throw new Error("expected result to be ok")
  }
}
