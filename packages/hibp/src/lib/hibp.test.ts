import { Result } from "better-result"
import { describe, expect, it, vi } from "vitest"

import { pwnedPassword } from "./hibp.ts"
import { assertErr, assertOk, HibpError } from "./types.ts"

// Known SHA-1 of "h3770_w0rld", independent of the hashing implementation.
const password = "h3770_w0rld"
const suffix = "C69099DAA225E4B202EBCDA64C59F54FCC9"

function jsonResponse(count: number) {
  return new Response(`${suffix}:${count}`)
}

describe("pwnedPassword", () => {
  it.each([0, 42])("returns Ok(%i) for a successful lookup", async (count) => {
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(jsonResponse(count))

    let result = await pwnedPassword(password, { fetch })
    assertOk(result)
    expect(result.value).toBe(count)
    expect(fetch).toHaveBeenCalledOnce()
  })

  it("passes a copy of caller options so lookup defaults cannot mutate them", async () => {
    let signal = new AbortController().signal
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(jsonResponse(0))
    let options = Object.freeze({ signal, fetch })

    let result = await pwnedPassword(password, options)
    assertOk(result)
    expect(options).toEqual({ signal, fetch })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it("forwards an explicit timeout", async () => {
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(jsonResponse(0))
    let timeout = vi.spyOn(AbortSignal, "timeout")

    try {
      let result = await pwnedPassword(password, { fetch, timeoutMs: 123 })
      assertOk(result)
      expect(timeout).toHaveBeenCalledWith(123)
    } finally {
      timeout.mockRestore()
    }
  })

  it.each([
    {
      reason: "invalid-input" as const,
      run: () => pwnedPassword(password, { timeoutMs: 0 }),
    },
    {
      reason: "http" as const,
      run: () =>
        pwnedPassword(password, {
          fetch: async () => new Response("nope", { status: 429 }),
        }),
    },
    {
      reason: "invalid-response" as const,
      run: () =>
        pwnedPassword(password, {
          fetch: async () => new Response("not-a-range-row"),
        }),
    },
  ])("preserves a lookup HibpError ($reason)", async ({ reason, run }) => {
    let result = await run()
    assertErr(result)
    expect(result.error).toBeInstanceOf(HibpError)
    expect(result.error.reason).toBe(reason)
  })

  it("preserves an Err returned by lookup", async () => {
    let result = await pwnedPassword(password, { timeoutMs: 0 })
    assertErr(result)
    expect(result.error).toMatchObject({
      reason: "invalid-input",
      message: "timeoutMs must be an integer between 1 and 2147483647",
    })
  })

  it("classifies an already aborted signal as cancelled", async () => {
    let controller = new AbortController()
    controller.abort()
    let fetch = vi.fn<typeof globalThis.fetch>()

    let result = await pwnedPassword(password, {
      signal: controller.signal,
      fetch,
    })
    assertErr(result)
    expect(result.error).toBeInstanceOf(HibpError)
    expect(result.error).toMatchObject({
      reason: "cancelled",
      message: "Password lookup cancelled",
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it("classifies caller cancellation ahead of a timeout error", async () => {
    let controller = new AbortController()
    let result = await pwnedPassword(password, {
      signal: controller.signal,
      fetch: async () => {
        controller.abort()
        throw new DOMException("sensitive transport detail", "TimeoutError")
      },
    })
    assertErr(result)
    expect(result.error).toBeInstanceOf(HibpError)
    expect(result.error).toMatchObject({
      reason: "cancelled",
      message: "Password lookup cancelled",
    })
  })

  it("classifies timeout errors", async () => {
    let result = await pwnedPassword(password, {
      fetch: async () => {
        throw new DOMException("sensitive transport detail", "TimeoutError")
      },
    })
    assertErr(result)
    expect(result.error).toBeInstanceOf(HibpError)
    expect(result.error).toMatchObject({
      reason: "timeout",
      message: "Password lookup timed out",
    })
  })

  it.each([
    new TypeError("sensitive transport detail"),
    new DOMException(
      "transport aborted without caller cancellation",
      "AbortError",
    ),
    "non-Error rejection",
    { name: "TimeoutError" },
    null,
  ])(
    "classifies unknown rejection %j as unavailable without exposing details",
    async (error) => {
      let result = await pwnedPassword(password, {
        fetch: async () => {
          throw error
        },
      })
      assertErr(result)
      expect(result.error).toBeInstanceOf(HibpError)
      expect(result.error).toMatchObject({
        reason: "unavailable",
        message: "Password lookup unavailable",
      })
    },
  )
})

describe("result assertions", () => {
  it("throws when assertOk receives an error result", () => {
    let result = Result.err(
      new HibpError({
        reason: "unavailable",
        message: "Password lookup unavailable",
      }),
    )
    expect(() => assertOk(result)).toThrow("expected result to be ok")
  })

  it("throws when assertErr receives a successful result", () => {
    expect(() => assertErr(Result.ok(0))).toThrow(
      "expected result to be an error",
    )
  })
})
