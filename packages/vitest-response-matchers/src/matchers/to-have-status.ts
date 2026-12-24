import type { MatcherResult } from "./matcher"

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("returns 201 after creating a post", () => {
 *   let response = new Response(null, { status: 201 })
 *   expect(response).toHaveStatus(201)
 * })
 * ```
 */
export function toHaveStatus(
  response: Response,
  status?: number,
): MatcherResult {
  if (!(response instanceof Response)) {
    return {
      message: () => `Expected a Response`,
      actual: response,
      pass: false,
    }
  }

  if (status === undefined) {
    status = 200
  }

  return {
    pass: response.status === status,
    message: () => `Expected status ${status}, but received ${response.status}`,
    expected: status,
    actual: response.status,
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toHaveStatus })

  it("toHaveStatus matcher", () => {
    let response = new Response("Hello, world!", { status: 200 })
    expect(response).toHaveStatus(200)
    expect(response).not.toHaveStatus(404)
  })

  it("defaults to status 200", () => {
    let response = new Response("Hello, world!")
    expect(response).toHaveStatus()
  })

  it.fails("fails when status does not match", () => {
    let response = new Response("Hello, world!", { status: 404 })
    expect(response).toHaveStatus()
  })
}
