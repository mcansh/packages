import { expect, expectTypeOf } from "vitest"

import "../dist/client.d.mts"

const response = new Response()
expectTypeOf(expect(response).toHaveStatus(200)).toEqualTypeOf<void>()
expectTypeOf(
  expect(response).toHaveCookie({
    name: "session",
    value: "abc",
    httpOnly: true,
    path: "/",
    sameSite: "Lax",
  }),
).toEqualTypeOf<void>()
expectTypeOf(
  expect(response).toHaveCookie({ name: "session" }),
).toEqualTypeOf<void>()
expectTypeOf(
  expect(response).toHaveCookie(
    "session=abc; Domain=example.com; Path=/admin; Max-Age=60; Secure; HttpOnly; SameSite=Lax",
  ),
).toEqualTypeOf<void>()
expectTypeOf(
  expect(response).toHaveCookies([{ name: "session", secure: true }]),
).toEqualTypeOf<void>()
expectTypeOf(
  expect(response).toHaveCookies([
    { name: "session", value: "abc", secure: true },
  ]),
).toEqualTypeOf<void>()

// @ts-expect-error A cookie expectation is one string or one object.
expect(response).toHaveCookie("session", "abc")
expectTypeOf(
  expect(response).toMatchResponse({ status: 200, statusText: "OK" }),
).toEqualTypeOf<Promise<void>>()
expectTypeOf(expect(response).toMatchResponse(response)).toEqualTypeOf<
  Promise<void>
>()
expectTypeOf(
  expect(() => {
    throw response
  }).toThrowResponse(response),
).toEqualTypeOf<Promise<void>>()
expectTypeOf(expect(response).toHaveJsonBody({ count: 2 })).toEqualTypeOf<
  Promise<void>
>()
expectTypeOf(expect(response).toHaveJsonBody(42)).toEqualTypeOf<Promise<void>>()
expectTypeOf(expect(response).toHaveJsonBody(null)).toEqualTypeOf<
  Promise<void>
>()
expectTypeOf(expect(response).toHaveTextBody(null)).toEqualTypeOf<
  Promise<void>
>()
expectTypeOf(expect(response).not.toHaveTextBody("")).toEqualTypeOf<
  Promise<void>
>()

// @ts-expect-error Status codes must be numbers.
expect(response).toHaveStatus("200")
