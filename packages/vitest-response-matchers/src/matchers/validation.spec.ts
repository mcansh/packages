import { SetCookie } from "@remix-run/headers/set-cookie"
import { expect, it } from "vitest"

import { describeSetCookie } from "./cookie.ts"
import {
  toHaveJsonBody,
  toHaveStatus,
  toHaveStatusText,
  toHaveStrictStatusText,
  toHaveTextBody,
  toMatchResponse,
  toThrowResponse,
} from "./index.ts"

it("describes every attribute a cookie sets", () => {
  expect(
    describeSetCookie(new SetCookie("session=abc; Path=/; HttpOnly")),
  ).toEqual({
    name: "session",
    value: "abc",
    path: "/",
    httpOnly: true,
  })
})

it.each([toHaveStatus, toHaveStatusText, toHaveStrictStatusText])(
  "rejects response-shaped objects with a useful diagnostic",
  async (matcher) => {
    let received = { status: 200, statusText: "OK" }
    // @ts-expect-error -- Exercise the public JavaScript input boundary.
    let result = await matcher(received)
    expect(result.pass).toBe(false)
    expect(result.actual).toBe(received)
    expect(result.message()).toBe("Expected a Response")
  },
)

it("rejects non-Response JSON inputs with a useful diagnostic", async () => {
  let received = { body: '{"ok":true}' }
  // @ts-expect-error -- Exercise the public JavaScript input boundary.
  let result = await toHaveJsonBody(received, { ok: true })
  expect(result.pass).toBe(false)
  expect(result.actual).toBe(received)
  expect(result.message()).toBe("Expected a Response")
})

it("preserves both bodies and failure details for mismatched JSON", async () => {
  let response = Response.json({ ok: false })
  let result = await toHaveJsonBody(response, { ok: true })
  expect(result).toMatchObject({
    pass: false,
    actual: { ok: false },
    expected: { ok: true },
  })
  expect(result.message()).toContain('{"ok":true}')
  expect(response.bodyUsed).toBe(false)
})

it("keeps a JSON expectation whose toJSON result is undefined", async () => {
  let payload = {
    toJSON() {
      return undefined
    },
  }
  let result = await toHaveJsonBody(Response.json(null), payload)
  expect(result.pass).toBe(false)
})

it("does not treat a non-finite JSON number as null", async () => {
  let response = new Response('{"value":1e400}', {
    headers: { "Content-Type": "application/json" },
  })
  let result = await toHaveJsonBody(response, { value: null })
  expect(result.pass).toBe(false)
  expect(result.actual).toEqual({ value: Infinity })
})

it("compares standalone JSON expectations through toJSON", async () => {
  let payload = {
    ok: true,
    toJSON() {
      return { ok: true }
    },
  }
  let result = await toHaveJsonBody(Response.json(payload), payload)
  expect(result.pass).toBe(true)
})

it("keeps an undefined body expectation in the failure details", async () => {
  let result = await toMatchResponse(
    new Response(null, { status: 200, statusText: "OK" }),
    { status: 404, statusText: "Not Found", body: undefined },
  )
  expect(result.pass).toBe(false)
  expect(result.actual).toEqual({
    status: 200,
    statusText: "OK",
    body: null,
  })
  expect(result.expected).toEqual({
    status: 404,
    statusText: "Not Found",
    body: undefined,
  })
})

it("rejects non-Response text inputs with a useful diagnostic", async () => {
  let received = { body: "hello" }
  // @ts-expect-error -- Exercise the public JavaScript input boundary.
  let result = await toHaveTextBody(received, "hello")
  expect(result.pass).toBe(false)
  expect(result.actual).toBe(received)
  expect(result.message()).toBe("Expected a Response")
})

it("preserves both bodies and failure details for mismatched text", async () => {
  let response = new Response("actual")
  let result = await toHaveTextBody(response, "expected")
  expect(result).toMatchObject({
    pass: false,
    actual: "actual",
    expected: "expected",
  })
  expect(result.message()).toContain('"expected"')
  expect(response.bodyUsed).toBe(false)
})

it("retains the diagnostic when the callback does not throw", async () => {
  let result = await toThrowResponse(() => new Response(), { status: 404 })
  expect(result).toMatchObject({
    pass: false,
    actual: null,
    expected: "[Response]",
  })
  expect(result.message()).toBe("Did not throw a Response")
})

it("reports the thrown value without boxing primitives", async () => {
  let thrownNull = await toThrowResponse(
    () => {
      throw null
    },
    { status: 500 },
  )
  expect(thrownNull.pass).toBe(false)
  expect(thrownNull.actual).toBe(null)

  let thrownString = await toThrowResponse(
    () => {
      throw "boom"
    },
    { status: 500 },
  )
  expect(thrownString.pass).toBe(false)
  expect(thrownString.actual).toBe("boom")
})
