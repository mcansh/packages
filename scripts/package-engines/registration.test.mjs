import { expect, test } from "vitest"
import "@mcansh/vitest-response-matchers"
import "@mcansh/vitest-response-matchers/client"
test("packed root export registers matchers against the compatible Vitest peer", async () => {
  expect(new Response("hello")).toHaveStatus(200)
  await expect(Response.json({ ok: true })).toHaveJsonBody({ ok: true })
  await expect(() => {
    throw new Response(null, { status: 404 })
  }).toThrowResponse({ status: 404 })
})

test("packed matchers preserve positive and negative assertion semantics", async () => {
  let response = Response.json(
    { ok: true },
    {
      status: 201,
      statusText: "Created",
      headers: { "X-Request-Id": "abc", "Set-Cookie": "session=abc; Path=/" },
    },
  )
  expect(response).toHaveStatus(201)
  expect(response).not.toHaveStatus(404)
  expect(() => expect(response).toHaveStatus(404)).toThrow("Expected status")
  expect(() => expect(response).not.toHaveStatus(201)).toThrow()
  expect(response).not.toHaveHeader("X-Missing")
  expect(() => expect(response).not.toHaveHeader("X-Request-Id")).toThrow(
    "to be absent",
  )
  expect(response).not.toHaveCookie({ name: "session", value: "other" })
  expect(() =>
    expect(response).toHaveCookie({ name: "session", value: "other" }),
  ).toThrow("other")
  await expect(response).not.toHaveJsonBody({ ok: false })
  await expect(expect(response).toHaveJsonBody({ ok: false })).rejects.toThrow()
  await expect(
    expect(response).not.toHaveJsonBody({ ok: true }),
  ).rejects.toThrow()
  await expect(response).not.toHaveTextBody("wrong")
  await expect(expect(response).toHaveTextBody("wrong")).rejects.toThrow()
  await expect(response).not.toMatchResponse({
    status: 404,
    statusText: "Not Found",
  })
  await expect(
    expect(response).toMatchResponse({ status: 404, statusText: "Not Found" }),
  ).rejects.toThrow()
  let throwResponse = () => {
    throw response
  }
  await expect(throwResponse).not.toThrowResponse({ status: 404 })
  await expect(
    expect(throwResponse).toThrowResponse({ status: 404 }),
  ).rejects.toThrow()
  expect(response.bodyUsed).toBe(false)
})
