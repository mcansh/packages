import { Result } from "better-result"

import { createHash } from "./hash.ts"
import type { PwnedPasswordOptions } from "./types.ts"
import { HibpError } from "./types.ts"

export async function lookup(
  password: string,
  options: PwnedPasswordOptions,
): Promise<Result<number, HibpError>> {
  options.timeoutMs ??= 5_000
  options.fetch ??= globalThis.fetch.bind(globalThis)

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Reject non-string passwords at the public input boundary.
  if (typeof password !== "string") {
    throw new HibpError({
      reason: "invalid-input",
      message: "Password must be a string",
    })
  }
  if (
    !Number.isSafeInteger(options.timeoutMs) ||
    options.timeoutMs < 1 ||
    options.timeoutMs > 2_147_483_647
  ) {
    return Result.err(
      new HibpError({
        reason: "invalid-input",
        message: "timeoutMs must be an integer between 1 and 2147483647",
      }),
    )
  }

  options.signal?.throwIfAborted()
  let hash = await createHash(password)
  let timeout = AbortSignal.timeout(options.timeoutMs)
  let signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout
  let body: string
  try {
    let response = await options.fetch(
      `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`,
      {
        headers: {
          "Add-Padding": "true",
          "User-Agent": "@mcansh/hibp",
        },
        signal,
        redirect: "manual",
        credentials: "omit",
      },
    )
    if (response.status !== 200) {
      // A cloned body can leave cancel() pending until the other branch closes.
      void response.body?.cancel().catch(() => {
        // The HTTP status is the lookup failure.
      })
      throw new HibpError({
        reason: "http",
        status: response.status,
        message: `Pwned Passwords lookup failed (HTTP ${response.status})`,
      })
    }

    body = await response.text()
    signal.throwIfAborted()
  } catch (error) {
    if (signal.aborted) {
      let cancelled = options.signal?.aborted
      throw new HibpError({
        reason: cancelled ? "cancelled" : "timeout",
        message: cancelled
          ? "Password lookup cancelled"
          : "Password lookup timed out",
      })
    }
    throw error
  }

  let count = 0
  // Validate the entire response before returning, including nonmatching rows.
  let lines = body.trim().split(/\r?\n/)
  for (let line of lines) {
    let match = /^([A-F0-9]{35}):([0-9]+)$/i.exec(line)
    let suffix = match?.[1]
    let exposureCount = Number(match?.[2])
    if (suffix === undefined || !Number.isSafeInteger(exposureCount)) {
      throw new HibpError({
        reason: "invalid-response",
        message: "Invalid Pwned Passwords response",
      })
    }
    if (suffix.toUpperCase() === hash.slice(5)) {
      count = Math.max(count, exposureCount)
    }
  }

  return Result.ok(count)
}
