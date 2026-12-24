import type { MatcherResult } from "./matcher"

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("returns a response body", () => {
 *   let response = new Response("Hello, world!")
 *   expect(response).toHaveBody()
 * })
 * ```
 */
export function toHaveBody(response: Response): MatcherResult {
  if (!(response instanceof Response)) {
    return {
      message: () => `Expected a Response`,
      actual: response,
      pass: false,
    }
  }

  return {
    message: () => `Expected response to have body`,
    pass: response.body !== null,
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toHaveBody })

  it("toHaveBody matcher", () => {
    let response = new Response("Hello, world!")
    expect(response).toHaveBody()
  })

  it.fails("fails when body is null", () => {
    let response = new Response(null)
    expect(response).toHaveBody()
  })

  it.fails("when passed something that is not a Response", () => {
    expect(Error).toHaveBody()
  })
}
