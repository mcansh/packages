import { afterEach, describe, expect, it, vi } from "vitest"

import { lookup } from "./lookup.ts"
import { assertErr, assertOk, HibpError } from "./types.ts"

// Known SHA-1 of "h3770_w0rld", independent of the hashing implementation.
const password = "h3770_w0rld"
const suffix = "C69099DAA225E4B202EBCDA64C59F54FCC9"
const otherSuffix = "0".repeat(35)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("lookup", () => {
  it("sends only the hash prefix with padding and privacy options", async () => {
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(`${suffix}:42`))

    let result = await lookup(password, { fetch })
    assertOk(result)
    expect(result.value).toBe(42)
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "https://api.pwnedpasswords.com/range/80452",
      {
        headers: {
          "Add-Padding": "true",
          "User-Agent": "@mcansh/hibp",
        },
        signal: expect.any(AbortSignal),
        redirect: "manual",
        credentials: "omit",
      },
    )
  })

  it("uses global fetch and a five-second timeout by default", async () => {
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(`${suffix}:1`))
    vi.stubGlobal("fetch", fetch)
    let timeout = vi.spyOn(AbortSignal, "timeout")

    let result = await lookup(password, {})
    assertOk(result)
    expect(result.value).toBe(1)
    expect(fetch).toHaveBeenCalledOnce()
    expect(timeout).toHaveBeenCalledExactlyOnceWith(5_000)
  })

  it("uses a custom timeout", async () => {
    let timeout = vi.spyOn(AbortSignal, "timeout")
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(`${suffix}:1`))

    let result = await lookup(password, { fetch, timeoutMs: 123 })
    assertOk(result)
    expect(result.value).toBe(1)
    expect(timeout).toHaveBeenCalledExactlyOnceWith(123)
  })

  it.each([
    [`${otherSuffix}:12`, 0],
    [`${suffix}:0`, 0],
    [`${otherSuffix}:0\n${suffix}:42`, 42],
    [`\r\n${suffix.toLowerCase()}:42\r\n${otherSuffix}:0\r\n`, 42],
    [`${suffix}:2\n${suffix}:42\n${suffix}:3`, 42],
    [`${suffix}:${Number.MAX_SAFE_INTEGER}`, Number.MAX_SAFE_INTEGER],
  ])("parses response %j as %i", async (body, count) => {
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(body))

    let result = await lookup(password, { fetch })
    assertOk(result)
    expect(result.value).toBe(count)
  })

  it.each([[null], [undefined], [123], [{}], [[]]])(
    "rejects non-string password %j before fetching",
    async (input) => {
      let fetch = vi.fn<typeof globalThis.fetch>()

      await expect(
        // @ts-expect-error -- runtime callers can pass a non-string password
        lookup(input, { fetch }),
      ).rejects.toMatchObject({
        _tag: "HibpError",
        reason: "invalid-input",
        message: "Password must be a string",
      })

      expect(fetch).not.toHaveBeenCalled()
    },
  )

  it.each([0, -1, 1.5, NaN, Infinity, 2_147_483_648])(
    "rejects invalid timeout %s before fetching",
    async (timeoutMs) => {
      let fetch = vi.fn<typeof globalThis.fetch>()

      let result = await lookup(password, { fetch, timeoutMs })
      assertErr(result)
      expect(result.error).toBeInstanceOf(HibpError)
      expect(result.error).toMatchObject({
        _tag: "HibpError",
        reason: "invalid-input",
        message: "timeoutMs must be an integer between 1 and 2147483647",
      })
      expect(fetch).not.toHaveBeenCalled()
    },
  )

  it.each([201, 302, 429, 500])(
    "rejects HTTP %i without reading the body",
    async (status) => {
      let response = new Response(`${suffix}:42`, { status })
      let text = vi.spyOn(response, "text")
      let cancel = vi.spyOn(response.body!, "cancel")
      let fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response)

      await expect(lookup(password, { fetch })).rejects.toMatchObject({
        _tag: "HibpError",
        reason: "http",
        status,
        message: `Pwned Passwords lookup failed (HTTP ${status})`,
      })
      expect(text).not.toHaveBeenCalled()
      expect(cancel).toHaveBeenCalledOnce()
    },
  )

  it("returns the HTTP error when a cloned error body stays open", async () => {
    let stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("busy"))
      },
    })
    let response = new Response(stream, { status: 429 })
    let held = response.clone()
    let fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response)

    await expect(
      lookup(password, { fetch, timeoutMs: 50 }),
    ).rejects.toMatchObject({
      reason: "http",
      status: 429,
      message: "Pwned Passwords lookup failed (HTTP 429)",
    })
    await held.body?.cancel()
  })

  it.each([
    "",
    "not a range response",
    `${"G".repeat(35)}:1`,
    `${suffix.slice(1)}:1`,
    `${suffix}0:1`,
    `${suffix}:-1`,
    `${suffix}:1.5`,
    `${suffix}:`,
    `${suffix}:${Number.MAX_SAFE_INTEGER + 1}`,
    `${suffix}:42\n${otherSuffix}:invalid`,
    `${suffix}:42\n\n${otherSuffix}:0`,
  ])(
    "rejects malformed response %j, including rows after a match",
    async (body) => {
      let fetch = vi
        .fn<typeof globalThis.fetch>()
        .mockResolvedValue(new Response(body))

      let result = lookup(password, { fetch })
      await expect(result).rejects.toBeInstanceOf(HibpError)
      await expect(result).rejects.toMatchObject({
        reason: "invalid-response",
      })
    },
  )

  it("rejects an already-aborted signal before fetching", async () => {
    let reason = new Error("cancelled")
    let fetch = vi.fn<typeof globalThis.fetch>()

    await expect(
      lookup(password, { fetch, signal: AbortSignal.abort(reason) }),
    ).rejects.toBe(reason)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("passes caller cancellation to the request signal", async () => {
    let controller = new AbortController()
    let reason = new Error("cancelled during request")
    let fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockImplementation(async (_url, init) => {
        controller.abort(reason)
        init?.signal?.throwIfAborted()
        return new Response(`${suffix}:42`)
      })

    await expect(
      lookup(password, { fetch, signal: controller.signal }),
    ).rejects.toMatchObject({ reason: "cancelled" })
  })

  it("checks cancellation after reading the response body", async () => {
    let controller = new AbortController()
    let reason = new Error("cancelled during body read")
    let response = new Response()
    vi.spyOn(response, "text").mockImplementation(async () => {
      controller.abort(reason)
      return `${suffix}:42`
    })
    let fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response)

    await expect(
      lookup(password, { fetch, signal: controller.signal }),
    ).rejects.toMatchObject({
      reason: "cancelled",
      message: "Password lookup cancelled",
    })
  })

  it("enforces the timeout through the response body read", async () => {
    let controller = new AbortController()
    let reason = new DOMException("timed out", "TimeoutError")
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal)
    let response = new Response()
    vi.spyOn(response, "text").mockImplementation(async () => {
      controller.abort(reason)
      return `${suffix}:42`
    })
    let fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response)

    await expect(
      lookup(password, {
        fetch,
        signal: new AbortController().signal,
      }),
    ).rejects.toMatchObject({
      reason: "timeout",
      message: "Password lookup timed out",
    })
  })

  it.each([
    ["caller", "request"],
    ["caller", "body"],
    ["caller", "post-read"],
    ["timeout", "request"],
    ["timeout", "body"],
    ["timeout", "post-read"],
    ["both", "request"],
    ["both", "body"],
    ["both", "post-read"],
  ])(
    "classifies %s abort during %s regardless of rejection name",
    async (source, stage) => {
      let caller = new AbortController()
      let timeout = new AbortController()
      vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeout.signal)
      let abort = () => {
        if (source !== "caller")
          timeout.abort(new DOMException("timeout", "TimeoutError"))
        if (source !== "timeout")
          caller.abort(new DOMException("custom reason", "TimeoutError"))
        if (stage !== "post-read")
          throw new DOMException("sensitive transport detail", "AbortError")
        return `${suffix}:42`
      }
      let response = new Response()
      vi.spyOn(response, "text").mockImplementation(async () => abort())
      let fetch = vi
        .fn<typeof globalThis.fetch>()
        .mockImplementation(async () => {
          if (stage === "request") abort()
          return response
        })

      await expect(
        lookup(password, { fetch, signal: caller.signal }),
      ).rejects.toMatchObject({
        reason: source === "timeout" ? "timeout" : "cancelled",
        message:
          source === "timeout"
            ? "Password lookup timed out"
            : "Password lookup cancelled",
      })
    },
  )

  it("propagates transport failures", async () => {
    let reason = new TypeError("network unavailable")
    let fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(reason)

    await expect(lookup(password, { fetch })).rejects.toBe(reason)
  })

  it("propagates response body failures", async () => {
    let reason = new Error("body read failed")
    let response = new Response()
    vi.spyOn(response, "text").mockRejectedValue(reason)
    let fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response)

    await expect(lookup(password, { fetch })).rejects.toBe(reason)
  })
})
