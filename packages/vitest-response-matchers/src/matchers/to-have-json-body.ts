import { jsonEquals } from "./json-equals.ts"
import { printExpected } from "./matcher.ts"
import type { JsonValue, Matcher } from "./matcher.ts"

type JsonBodyResult = Promise<
  | {
      message: () => string
      actual: never
      pass: boolean
      expected?: undefined
    }
  | {
      message: () => string
      pass: boolean
      actual: any
      expected: JsonValue
    }
>

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("returns a JSON greeting", async () => {
 *   let response = Response.json({ message: "Hello, world!" })
 *   await expect(response).toHaveJsonBody({ message: "Hello, world!" })
 * })
 * ```
 */
export async function toHaveJsonBody(
  response: Response,
  expected: JsonValue,
): JsonBodyResult
export async function toHaveJsonBody(
  this: ThisParameterType<Matcher> | void,
  response: Response,
  expected: JsonValue,
): JsonBodyResult
export async function toHaveJsonBody(
  this: ThisParameterType<Matcher> | void,
  response: Response,
  expected: JsonValue,
) {
  if (!(response instanceof Response)) {
    return {
      message: () => `Expected a Response`,
      actual: response,
      pass: false,
    }
  }

  let body = await response.clone().json()

  return {
    message: () =>
      `Expected response to have JSON body ${printExpected(this, expected)}`,
    pass: jsonEquals(this, body, expected),
    actual: body,
    expected,
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toHaveJsonBody })

  it("toHaveJsonBody matcher", async () => {
    let response = Response.json({ message: "Hello, world!" })
    await expect(response).toHaveJsonBody({ message: "Hello, world!" })
  })

  it("compares nested objects independently of key order", async () => {
    let response = Response.json({ a: 1, nested: { b: 2, c: 3 } })
    await expect(response).toHaveJsonBody({ nested: { c: 3, b: 2 }, a: 1 })
    expect(response.bodyUsed).toBe(false)
    await expect(response.json()).resolves.toEqual({
      a: 1,
      nested: { b: 2, c: 3 },
    })
  })

  it.each([null, true, 42, "hello", [1, 2]])(
    "matches JSON value %j",
    async (value) => {
      await expect(Response.json(value)).toHaveJsonBody(value)
    },
  )

  it("uses Vitest asymmetric equality", async () => {
    await expect(Response.json({ count: 2 })).toHaveJsonBody({
      count: expect.any(Number),
    })
  })

  it("does not match a non-finite JSON number to null", async () => {
    let response = new Response('{"value":1e400}', {
      headers: { "Content-Type": "application/json" },
    })
    await expect(
      expect(response).toHaveJsonBody({ value: null }),
    ).rejects.toThrow()
  })

  it("matches a payload through toJSON", async () => {
    let payload = {
      message: "Hello, world!",
      toJSON() {
        return { message: "Hello, world!" }
      },
    }
    await expect(Response.json(payload)).toHaveJsonBody(payload)
  })

  it("rejects different values and array order", async () => {
    await expect(Response.json({ count: 2 })).not.toHaveJsonBody({ count: 3 })
    await expect(Response.json([1, 2])).not.toHaveJsonBody([2, 1])
    await expect(
      expect(Response.json({ count: 2 })).toHaveJsonBody({ count: 3 }),
    ).rejects.toThrow()
  })
}
