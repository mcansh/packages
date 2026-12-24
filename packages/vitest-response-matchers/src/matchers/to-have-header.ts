import type { MatcherResult } from "./matcher"

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("disables caching", () => {
 *   let response = new Response(null, {
 *     headers: { "Cache-Control": "no-store" },
 *   })
 *   expect(response).toHaveHeader("Cache-Control", "no-store")
 * })
 * ```
 */
export function toHaveHeader(
  response: Response | ResponseInit,
  header: string,
  expected?: string,
): MatcherResult {
  let headers =
    response.headers instanceof Headers
      ? response.headers
      : new Headers(response.headers)

  if (expected == undefined) {
    let present = headers.has(header)
    return {
      pass: present,
      message: () =>
        present
          ? `Expected response header "${header}" to be absent, but it was found`
          : `Expected response header "${header}" to be present, but it was not found`,
      actual: headers.get(header),
      expected: undefined,
    }
  }

  let actual = headers.get(header)

  return {
    message: () =>
      `Expected response header "${header}" to be "${expected}", but got "${actual}"`,
    pass: actual === expected,
    actual,
    expected,
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toHaveHeader })

  it("toHaveHeader matcher", () => {
    let response = new Response("Hello, world!", {
      headers: { "X-Custom-Header": "custom-value" },
    })
    expect(response).toHaveHeader("x-custom-header", "custom-value")
  })

  it("ResponseInit", () => {
    expect({ headers: { "X-Custom-Header": "custom-value" } }).toHaveHeader(
      "x-custom-header",
      "custom-value",
    )
  })

  it.fails("toHaveHeader matcher - negative case", () => {
    let response = new Response("Hello, world!", {
      headers: { "X-Custom-Header": "custom-value" },
    })
    expect(response).toHaveHeader("x-custom-header", "wrong-value")
  })

  it("only checks for presence of header", () => {
    let response = new Response("Hello, world!", {
      headers: { "X-Custom-Header": "custom-value" },
    })
    expect(response).toHaveHeader("x-custom-header")
  })

  it.fails("fails when header is not present", () => {
    let response = new Response("Hello, world!")
    expect(response).toHaveHeader("x-cache-hit")
  })

  it("reports a missing header as not present", () => {
    expect(() => {
      expect(new Response("Hello, world!")).toHaveHeader("x-cache-hit")
    }).toThrow("to be present")
  })

  it("reports a present header when absence is expected", () => {
    let response = new Response("Hello, world!", {
      headers: { "X-Custom-Header": "custom-value" },
    })
    expect(() => {
      expect(response).not.toHaveHeader("x-custom-header")
    }).toThrow("to be absent")
  })
}
