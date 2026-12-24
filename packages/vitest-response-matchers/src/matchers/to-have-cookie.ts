import { SetCookie } from "@remix-run/headers/set-cookie"

import {
  cookieMatches,
  describeCookie,
  describeSetCookie,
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
 *     headers: { "Set-Cookie": "session=abc; Path=/" },
 *   })
 *   expect(response).toHaveCookie({ name: "session", value: "abc" })
 * })
 * ```
 */
export function toHaveCookie(
  response: Response | ResponseInit,
  expected: ExpectedCookie,
): Awaited<MatcherResult> {
  let cookies = responseHeaders(response)
    .getSetCookie()
    .map((cookie) => new SetCookie(cookie))
  let name = isCookieRecord(expected)
    ? expected.name
    : new SetCookie(expected).name
  let named = cookies.filter((cookie) => cookie.name === name)
  let matched = cookies.find((cookie) => cookieMatches(cookie, expected))
  let reported =
    isCookieRecord(expected) && Object.hasOwn(expected, "value")
      ? (named.find((cookie) => cookie.value === expected.value) ?? named[0])
      : named[0]

  return {
    pass: matched !== undefined,
    message: () => {
      if (!reported) return `Expected cookie "${name}" to be present`
      return `Expected cookie "${name}" to match ${JSON.stringify(describeCookie(expected))}`
    },
    actual: reported ? describeSetCookie(reported, expected) : undefined,
    expected: describeCookie(expected),
  }
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest

  expect.extend({ toHaveCookie })

  it("matches a cookie object by name and value", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookie({ name: "session", value: "abc" })
  })

  it("rejects a different cookie value", () => {
    expect(() => {
      expect({
        headers: { "Set-Cookie": "session=abc; Path=/" },
      }).toHaveCookie({ name: "session", value: "xyz" })
    }).toThrow("xyz")
  })

  it("rejects a missing cookie", () => {
    expect(() => {
      expect(new Response(null)).toHaveCookie({
        name: "session",
        value: "abc",
      })
    }).toThrow("session")
  })

  it("matches a cookie by name when value is omitted", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookie({ name: "session" })
  })

  it("matches listed cookie attributes", () => {
    expect({
      headers: {
        "Set-Cookie":
          "session=abc; Domain=example.com; Path=/admin; Max-Age=60; Secure; HttpOnly; SameSite=Lax",
      },
    }).toHaveCookie({
      name: "session",
      value: "abc",
      domain: "example.com",
      path: "/admin",
      maxAge: 60,
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
    })
  })

  it("rejects a different path", () => {
    expect(() => {
      expect({
        headers: { "Set-Cookie": "session=abc; Path=/" },
      }).toHaveCookie({ name: "session", value: "abc", path: "/admin" })
    }).toThrow("path")
  })

  it("rejects a listed attribute the cookie does not set", () => {
    expect(() => {
      expect({
        headers: { "Set-Cookie": "session=abc" },
      }).toHaveCookie({ name: "session", value: "abc", path: "/admin" })
    }).toThrow("path")
  })

  it("matches an expiration date", () => {
    expect({
      headers: {
        "Set-Cookie": "session=abc; Expires=Wed, 21 Oct 2015 07:28:00 GMT",
      },
    }).toHaveCookie({
      name: "session",
      value: "abc",
      expires: new Date("Wed, 21 Oct 2015 07:28:00 GMT"),
    })
  })

  it("rejects a different expiration date", () => {
    expect(() => {
      expect({
        headers: {
          "Set-Cookie": "session=abc; Expires=Wed, 21 Oct 2015 07:28:00 GMT",
        },
      }).toHaveCookie({
        name: "session",
        value: "abc",
        expires: new Date("Thu, 22 Oct 2015 07:28:00 GMT"),
      })
    }).toThrow("expires")
  })

  it("matches a Set-Cookie string after normalization", () => {
    expect({
      headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" },
    }).toHaveCookie("session=abc;path=/;httponly")
  })

  it("rejects a Set-Cookie string when another attribute differs", () => {
    let result = toHaveCookie(
      { headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" } },
      "session=abc; Path=/",
    )

    expect(result.pass).toBe(false)
    expect(result.expected).toBe(
      new SetCookie("session=abc; Path=/").toString(),
    )
    expect(result.actual).toBe(
      new SetCookie("session=abc; Path=/; HttpOnly").toString(),
    )
  })
}
