import { readComparableBody } from "./body.ts"
import type { ComparableBody } from "./body.ts"
import { matcherEquals } from "./matcher.ts"
import type { Matcher } from "./matcher.ts"

type ResponseFields = {
  status: number
  statusText: string
  headers?: HeadersInit
  body?: string | null
}

function isResponse(value: Response | ResponseFields): value is Response {
  return value instanceof Response
}

function headerNames(headers: Headers): Array<string> {
  return [...new Set([...headers.keys()].map((name) => name.toLowerCase()))]
}

function headerValue(
  headers: Headers,
  name: string,
): string | Array<string> | null {
  if (name === "set-cookie") {
    return headers.getSetCookie().slice().sort()
  }
  return headers.get(name)
}

function sameHeaderValue(
  actual: string | Array<string> | null,
  expected: string | Array<string> | null,
): boolean {
  if (Array.isArray(actual) || Array.isArray(expected)) {
    if (!Array.isArray(actual) || !Array.isArray(expected)) return false
    return (
      actual.length === expected.length &&
      actual.every((value, index) => value === expected[index])
    )
  }
  return actual === expected
}

function headersMatch(
  actual: Headers,
  expected: Headers,
  exact: boolean,
): boolean {
  let names = exact
    ? new Set([...headerNames(actual), ...headerNames(expected)])
    : new Set(headerNames(expected))

  for (let name of names) {
    if (
      !sameHeaderValue(headerValue(actual, name), headerValue(expected, name))
    ) {
      return false
    }
  }
  return true
}

function headerRecord(
  headers: Headers,
): Record<string, string | Array<string>> {
  let record: Record<string, string | Array<string>> = {}
  for (let name of headerNames(headers)) {
    let value = headerValue(headers, name)
    if (value !== null) record[name] = value
  }
  return record
}

type MatchDetails = {
  status: number
  statusText: string
  headers?: Record<string, string | Array<string>>
  body?: ComparableBody
}

function matchDetails(
  status: number,
  statusText: string,
  headers: Record<string, string | Array<string>> | undefined,
  body: ComparableBody | undefined,
  compareHeaders: boolean,
  compareBody: boolean,
): MatchDetails {
  let details: MatchDetails = { status, statusText }
  if (compareHeaders && headers) details.headers = headers
  if (compareBody) details.body = body ?? null
  return details
}

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("matches both the status code and status text", async () => {
 *   let response = new Response("Hello", {
 *     status: 200,
 *     statusText: "OK",
 *     headers: { "Content-Type": "text/plain" },
 *   })
 *   await expect(response).toMatchResponse({
 *     status: 200,
 *     statusText: "OK",
 *     headers: { "Content-Type": "text/plain" },
 *     body: "Hello",
 *   })
 * })
 * ```
 */
export async function toMatchResponse(
  this: ThisParameterType<Matcher> | void,
  received: Response,
  expected: Response | ResponseFields,
) {
  if (!(received instanceof Response)) {
    return {
      message: () => `Expected a Response`,
      pass: false,
    }
  }

  let compareHeaders = isResponse(expected) || expected.headers !== undefined
  let compareBody = isResponse(expected) || Object.hasOwn(expected, "body")
  let expectedHeaders = isResponse(expected)
    ? expected.headers
    : new Headers(expected.headers)
  let actualBody = compareBody
    ? isResponse(expected)
      ? await readComparableBody(received)
      : received.body === null
        ? null
        : await received.clone().text()
    : undefined
  let expectedBody = compareBody
    ? isResponse(expected)
      ? await readComparableBody(expected)
      : expected.body
    : undefined
  let headersPass =
    !compareHeaders ||
    headersMatch(received.headers, expectedHeaders, isResponse(expected))
  let bodyPass = !compareBody || matcherEquals(this, actualBody, expectedBody)
  let pass =
    received.status === expected.status &&
    received.statusText === expected.statusText &&
    headersPass &&
    bodyPass

  return {
    message() {
      return `Expected response to match status ${expected.status} and status text "${expected.statusText}"`
    },
    pass,
    actual: matchDetails(
      received.status,
      received.statusText,
      compareHeaders ? headerRecord(received.headers) : undefined,
      compareBody ? actualBody : undefined,
      compareHeaders,
      compareBody,
    ),
    expected: matchDetails(
      expected.status,
      expected.statusText,
      compareHeaders ? headerRecord(expectedHeaders) : undefined,
      compareBody ? expectedBody : undefined,
      compareHeaders,
      compareBody,
    ),
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toMatchResponse })

  it("should match the response status and statusText", async () => {
    let received = new Response(null, { status: 200, statusText: "OK" })
    let expected = { status: 200, statusText: "OK" }
    await expect(received).toMatchResponse(expected)
  })

  it.fails("fails when passing a non response", async () => {
    let received = { status: 200, statusText: "OK" }
    let expected = { status: 200, statusText: "OK" }
    await expect(received).toMatchResponse(expected)
  })

  it.fails("fails when passing no match", async () => {
    let received = new Response(null, { status: 200, statusText: "OK" })
    let expected = { status: 404, statusText: "Not Found" }
    await expect(received).toMatchResponse(expected)
  })

  it("rejects a response with a different body", async () => {
    await expect(
      expect(
        new Response("hello", { status: 200, statusText: "OK" }),
      ).toMatchResponse(
        new Response("goodbye", { status: 200, statusText: "OK" }),
      ),
    ).rejects.toThrow()
  })

  it("rejects a response with a different header", async () => {
    await expect(
      expect(
        new Response(null, {
          status: 200,
          statusText: "OK",
          headers: { "X-Request-Id": "abc" },
        }),
      ).toMatchResponse(
        new Response(null, {
          status: 200,
          statusText: "OK",
          headers: { "X-Request-Id": "xyz" },
        }),
      ),
    ).rejects.toThrow()
  })

  it("matches json bodies regardless of key order", async () => {
    await expect(
      Response.json({ b: 2, a: 1 }, { status: 200, statusText: "OK" }),
    ).toMatchResponse(
      Response.json({ a: 1, b: 2 }, { status: 200, statusText: "OK" }),
    )
  })

  it("matches an explicit text body and listed headers", async () => {
    await expect(
      new Response("hello", {
        status: 201,
        statusText: "Created",
        headers: { "X-Request-Id": "abc" },
      }),
    ).toMatchResponse({
      status: 201,
      statusText: "Created",
      headers: { "X-Request-Id": "abc" },
      body: "hello",
    })
  })
}
