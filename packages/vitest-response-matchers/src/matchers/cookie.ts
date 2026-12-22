import { SetCookie } from "@remix-run/headers/set-cookie"

export type CookieAttributes = {
  domain?: string
  expires?: Date
  httpOnly?: true
  maxAge?: number
  path?: string
  sameSite?: "Strict" | "Lax" | "None"
  secure?: true
}

export type ExpectedCookie =
  | string
  | ({ name: string; value?: string } & CookieAttributes)

let attributeKeys = [
  "domain",
  "expires",
  "httpOnly",
  "maxAge",
  "path",
  "sameSite",
  "secure",
] as const

type AttributeKey = (typeof attributeKeys)[number]

export function responseHeaders(response: Response | ResponseInit): Headers {
  return response.headers instanceof Headers
    ? response.headers
    : new Headers(response.headers)
}

export function isCookieRecord(
  cookie: ExpectedCookie,
): cookie is { name: string; value?: string } & CookieAttributes {
  return typeof cookie !== "string"
}

function listedAttributes(cookie: CookieAttributes): Array<AttributeKey> {
  return attributeKeys.filter((key) => Object.hasOwn(cookie, key))
}

export function cookieMatches(
  cookie: SetCookie,
  expected: ExpectedCookie,
): boolean {
  if (!isCookieRecord(expected)) {
    return cookie.toString() === new SetCookie(expected).toString()
  }

  if (cookie.name !== expected.name) return false
  if (Object.hasOwn(expected, "value") && cookie.value !== expected.value) {
    return false
  }

  for (let key of listedAttributes(expected)) {
    if (key === "expires") {
      if (cookie.expires?.getTime() !== expected.expires?.getTime())
        return false
      continue
    }
    if (cookie[key] !== expected[key]) return false
  }

  return true
}

export function describeCookie(
  cookie: ExpectedCookie,
): string | Record<string, unknown> {
  if (!isCookieRecord(cookie)) return new SetCookie(cookie).toString()

  let described: Record<string, unknown> = { name: cookie.name }
  if (Object.hasOwn(cookie, "value")) described.value = cookie.value
  for (let key of listedAttributes(cookie)) {
    described[key] =
      key === "expires" ? cookie.expires?.toISOString() : cookie[key]
  }
  return described
}

export function describeSetCookie(
  cookie: SetCookie,
  expected?: ExpectedCookie,
): string | Record<string, unknown> {
  if (expected && !isCookieRecord(expected)) return cookie.toString()

  let keys =
    expected && isCookieRecord(expected)
      ? listedAttributes(expected)
      : attributeKeys.filter((key) => cookie[key] !== undefined)

  let described: Record<string, unknown> = { name: cookie.name }
  if (
    !expected ||
    !isCookieRecord(expected) ||
    Object.hasOwn(expected, "value")
  ) {
    described.value = cookie.value
  }
  for (let key of keys) {
    if (cookie[key] === undefined) continue
    described[key] =
      key === "expires" ? cookie.expires?.toISOString() : cookie[key]
  }
  return described
}
