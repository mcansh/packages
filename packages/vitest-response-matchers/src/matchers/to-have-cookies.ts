import { SetCookie } from "@remix-run/headers/set-cookie"

import {
  cookieMatches,
  describeCookie,
  isCookieRecord,
  responseHeaders,
} from "./cookie.ts"
import type { ExpectedCookie } from "./cookie.ts"
import type { MatcherResult } from "./matcher.ts"

/**
 * @example
 * ```ts
 * import { expect, it } from "vitest"
 * import "@mcansh/vitest-response-matchers"
 * import type {} from "@mcansh/vitest-response-matchers/client"
 *
 * it("sets the session cookie", () => {
 *   let response = new Response(null, {
 *     headers: { "Set-Cookie": "sessionId=abc123; Path=/" },
 *   })
 *   expect(response).toHaveCookies(["sessionId=abc123; Path=/"])
 *   expect(response).toHaveCookies([{ name: "sessionId", value: "abc123" }])
 *   expect(response).toHaveCookies([{ name: "sessionId" }], { strict: true })
 * })
 * ```
 */
export function toHaveCookies(
  response: Response | ResponseInit,
  cookies: Array<ExpectedCookie>,
  options?: { strict?: boolean },
): Awaited<MatcherResult> {
  let responseCookies = responseHeaders(response)
    .getSetCookie()
    .map((cookie) => new SetCookie(cookie))
  let structured = cookies.some(isCookieRecord)
  let expectedCookies = structured
    ? cookies.map(describeCookie)
    : cookies.map((cookie) => new SetCookie(cookie).toString()).sort()
  let actualCookies = structured
    ? responseCookies.map((cookie) => cookie.toString()).sort()
    : responseCookies.map((cookie) => cookie.toString()).sort()

  if (responseCookies.length === 0) {
    return {
      pass: false,
      message: () =>
        `Expected "Set-Cookie" header to be present, but it was not found`,
      actual: actualCookies,
      expected: expectedCookies,
    }
  }

  let used = new Set<number>()
  for (let expected of cookies) {
    let index = responseCookies.findIndex(
      (cookie, cookieIndex) =>
        !used.has(cookieIndex) && cookieMatches(cookie, expected),
    )
    if (index !== -1) used.add(index)
  }

  let pass = options?.strict
    ? used.size === cookies.length && used.size === responseCookies.length
    : used.size > 0

  return {
    pass,
    message: () => `Expected response to have cookies: ${expectedCookies}`,
    expected: expectedCookies,
    actual: actualCookies,
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toHaveCookies })

  it("toHaveCookies matcher", () => {
    let headers = new Headers()
    headers.append("Set-Cookie", "sessionId=abc123; Path=/")
    headers.append("Set-Cookie", "userId=xyz789; Path=/")
    headers.append("Set-Cookie", "anotherId=def456;Path=/;httpOnly")
    let response = new Response("Hello, world!", { headers })
    expect(response).toHaveCookies(["sessionId=abc123; Path=/"])
  })

  it("toHaveCookies matcher with inline headers", () => {
    expect({
      headers: { "Set-Cookie": "sessionId=abc123; Path=/" },
    }).toHaveCookies(["sessionId=abc123; Path=/"])
  })

  it.fails("fails if no cookies are present", () => {
    let response = new Response("Hello, world!")
    expect(response).toHaveCookies(["sessionId=abc123; Path=/"])
  })

  it.fails("toHaveCookies matcher - negative case", () => {
    let response = new Response("Hello, world!", {
      headers: { "Set-Cookie": "sessionId=abc123; Path=/" },
    })
    expect(response).toHaveCookies(["sessionId=wrongValue"])
  })

  it.fails("strict mode ensures all cookies are accounted for", () => {
    let headers = new Headers()
    headers.append("Set-Cookie", "sessionId=abc123; Path=/")
    headers.append("Set-Cookie", "userId=xyz789; Path=/")
    let response = new Response("Hello, world!", { headers })
    expect(response).toHaveCookies(["sessionId=abc123; Path=/"], {
      strict: true,
    })
  })

  it("strict mode ensures all cookies are accounted for", () => {
    let headers = new Headers()
    headers.append("Set-Cookie", "sessionId=abc123; Path=/")
    headers.append("Set-Cookie", "userId=xyz789; Path=/")
    let response = new Response("Hello, world!", { headers })
    expect(response).toHaveCookies(
      ["sessionId=abc123; Path=/", "userId=xyz789; Path=/"],
      { strict: true },
    )
  })

  it("preserves Expires dates and multiple Set-Cookie headers", () => {
    let headers = new Headers()
    headers.append(
      "Set-Cookie",
      "session=abc; Expires=Wed, 21 Oct 2015 07:28:00 GMT; Path=/",
    )
    headers.append("Set-Cookie", "user=xyz; Path=/")
    expect({ headers }).toHaveCookies(
      [
        "session=abc; Path=/; Expires=Wed, 21 Oct 2015 07:28:00 GMT",
        "user=xyz; Path=/",
      ],
      { strict: true },
    )
  })

  it("normalizes formatting on both sides", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookies(["session=abc;path=/;httponly"], { strict: true })
  })

  it("reports the same normalized cookies in expected, actual, and the message", () => {
    let match = toHaveCookies(
      { headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" } },
      ["session=abc;path=/;httponly"],
      { strict: true },
    )
    expect(match.pass).toBe(true)
    expect(match.expected).toEqual(match.actual)

    let mismatch = toHaveCookies({ headers: { "Set-Cookie": "b=2; Path=/" } }, [
      "a=1; Path=/",
    ])
    expect(mismatch.pass).toBe(false)
    expect(mismatch.expected).toEqual(["a=1; Path=/"])
    expect(mismatch.actual).toEqual(["b=2; Path=/"])
    expect(mismatch.message()).toBe(
      "Expected response to have cookies: a=1; Path=/",
    )
  })

  it("strict mode rejects extra expected cookies and duplicate mismatches", () => {
    let response = { headers: { "Set-Cookie": "session=abc; Path=/" } }
    expect(response).not.toHaveCookies(
      ["session=abc; Path=/", "user=xyz; Path=/"],
      { strict: true },
    )
    expect(response).not.toHaveCookies(
      ["session=abc; Path=/", "session=abc; Path=/"],
      { strict: true },
    )
    let headers = new Headers()
    headers.append("Set-Cookie", "session=abc; Path=/")
    headers.append("Set-Cookie", "session=abc; Path=/")
    expect({ headers }).not.toHaveCookies(
      ["session=abc; Path=/", "user=xyz; Path=/"],
      { strict: true },
    )
  })

  it("non-strict mode continues to match any expected cookie", () => {
    expect({ headers: { "Set-Cookie": "session=abc; Path=/" } }).toHaveCookies([
      "session=abc; Path=/",
      "missing=value",
    ])
  })

  it("matches a structured cookie by name when value is omitted", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookies([{ name: "session" }])
  })

  it("matches structured cookies without requiring unlisted attributes", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookies([{ name: "session", value: "abc", httpOnly: true }])
  })

  it("strict structured cookies ignore unlisted attributes and reject extras", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookies([{ name: "session", value: "abc", path: "/" }], {
      strict: true,
    })

    let headers = new Headers()
    headers.append("Set-Cookie", "session=abc; Path=/")
    headers.append("Set-Cookie", "user=xyz; Path=/")
    expect(() => {
      expect({ headers }).toHaveCookies(
        [{ name: "session", value: "abc", path: "/" }],
        { strict: true },
      )
    }).toThrow()
  })

  it("non-strict structured cookies pass when any cookie matches", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/" },
    }).toHaveCookies([
      { name: "missing", value: "no" },
      { name: "session", value: "abc", path: "/" },
    ])
  })
}
