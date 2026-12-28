import { readFileSync } from "node:fs"

import { expect, test } from "vitest"

const consumer = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
)
const matchersInstalled = Object.hasOwn(
  consumer.dependencies,
  "@mcansh/vitest-response-matchers",
)

test.skipIf(!matchersInstalled)(
  "packed root export registers matchers against the compatible Vitest peer",
  async () => {
    await import("@mcansh/vitest-response-matchers")
    await import("@mcansh/vitest-response-matchers/client")
    expect(new Response("hello")).toHaveStatus(200)
    await expect(Response.json({ ok: true })).toHaveJsonBody({ ok: true })
    await expect(() => {
      throw new Response(null, { status: 404 })
    }).toThrowResponse({ status: 404 })
  },
)
