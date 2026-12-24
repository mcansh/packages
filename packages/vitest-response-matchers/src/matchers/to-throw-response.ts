import { readComparableBody } from "./body.ts"
import type { ComparableBody } from "./body.ts"
import { matcherEquals } from "./matcher.ts"
import type { Matcher } from "./matcher.ts"

type ThrownValue =
  | null
  | undefined
  | void
  | boolean
  | number
  | string
  | bigint
  | symbol
  | object

type ResponseCallback = () => ThrownValue | Promise<ThrownValue>

type ThrowResponseResult = Promise<
  | {
      message: () => string
      pass: boolean
      actual: ThrownValue
      expected: string
    }
  | {
      message: () => string
      pass: boolean
      actual: {
        status: number
        statusText: string
        body?: undefined
      }
      expected: {
        status: number
        statusText: string
        body?: undefined
      }
    }
  | {
      message: () => string
      pass: boolean
      actual: {
        status: number
        statusText: string
        body: ComparableBody
      }
      expected: {
        status: number
        statusText: string
        body: ComparableBody
      }
    }
>

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("throws a 404 response for a missing post", async () => {
 *   function loadPost() {
 *     throw new Response("Post missing", { status: 404 })
 *   }
 *
 *   await expect(loadPost).toThrowResponse(
 *     new Response("Post missing", { status: 404 }),
 *   )
 * })
 * ```
 */
export async function toThrowResponse(
  received: ResponseCallback,
  expected: Response | ResponseInit,
): ThrowResponseResult
export async function toThrowResponse(
  this: ThisParameterType<Matcher> | void,
  received: ResponseCallback,
  expected: Response | ResponseInit,
): ThrowResponseResult
export async function toThrowResponse(
  this: ThisParameterType<Matcher> | void,
  received: ResponseCallback,
  expected: Response | ResponseInit,
) {
  let thrown: ThrownValue = null

  try {
    await received()
  } catch (error) {
    // SAFETY: A thrown JavaScript value is one of the ThrownValue cases.
    thrown = error as ThrownValue
  }

  if (!(thrown instanceof Response)) {
    return {
      message: () => `Did not throw a Response`,
      pass: false,
      actual: thrown,
      expected: `[Response]`,
    }
  }

  if (!(expected instanceof Response)) {
    let expectedResponse = new Response(null, expected)
    return {
      message: () => `Expected to throw a Response`,
      pass:
        thrown.status === expectedResponse.status &&
        thrown.statusText === expectedResponse.statusText,
      actual: {
        status: thrown.status,
        statusText: thrown.statusText,
      },
      expected: {
        status: expectedResponse.status,
        statusText: expectedResponse.statusText,
      },
    }
  }

  let actualBody = await readComparableBody(thrown)
  let expectedBody = await readComparableBody(expected)

  return {
    message: () => `Expected to throw a Response`,
    pass:
      thrown.status === expected.status &&
      thrown.statusText === expected.statusText &&
      matcherEquals(this, actualBody, expectedBody),
    actual: {
      status: thrown.status,
      statusText: thrown.statusText,
      body: actualBody,
    },
    expected: {
      status: expected.status,
      statusText: expected.statusText,
      body: expectedBody,
    },
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest
  expect.extend({ toThrowResponse })

  it("fails when the callback does not throw", async () => {
    await expect(
      toThrowResponse(() => new Response(), { status: 200 }),
    ).resolves.toMatchObject({
      pass: false,
      actual: null,
    })
  })

  it("should throw a Response with the expected status and statusText", async () => {
    let expected = new Response("Not Found", { status: 404 })
    await expect(() => {
      throw expected
    }).toThrowResponse(expected)
  })

  it("should throw a Response with the expected status and statusText when using ResponseInit", async () => {
    let expected = { status: 404, statusText: "Not Found" }
    await expect(() => {
      throw new Response("Not Found", expected)
    }).toThrowResponse(expected)
  })

  it.fails("fails when passing a non response", async () => {
    let received = { status: 200, statusText: "OK" }
    let expected = { status: 200, statusText: "OK" }
    await expect(() => {
      throw received
    }).toThrowResponse(expected)
  })

  it.fails("should not throw a Response with different status or statusText", async () => {
    let expected = new Response("Not Found", { status: 404 })
    await expect(() => {
      throw new Response("Internal Server Error", { status: 500 })
    }).toThrowResponse(expected)
  })

  it("rejects a thrown response with a different status", async () => {
    await expect(
      expect(() => {
        throw new Response("Internal Server Error", { status: 500 })
      }).toThrowResponse({ status: 404, statusText: "Not Found" }),
    ).rejects.toThrow("Expected to throw a Response")
  })

  it("rejects a thrown response with a different body", async () => {
    await expect(
      expect(() => {
        throw new Response("nope", { status: 404, statusText: "Not Found" })
      }).toThrowResponse(
        new Response("Not Found", { status: 404, statusText: "Not Found" }),
      ),
    ).rejects.toThrow()
  })

  it("awaits an async function and compares json bodies", async () => {
    await expect(async () => {
      throw Response.json(
        { b: 2, a: 1 },
        { status: 422, statusText: "Unprocessable" },
      )
    }).toThrowResponse(
      Response.json(
        { a: 1, b: 2 },
        { status: 422, statusText: "Unprocessable" },
      ),
    )
  })
}
