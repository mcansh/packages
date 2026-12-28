import { toHaveJsonBody } from "@mcansh/vitest-response-matchers/matchers"
import * as matchers from "@mcansh/vitest-response-matchers/matchers"
import "@mcansh/vitest-response-matchers/client"
import { expect } from "vitest"

interface Payload {
  ok: boolean
  nested?: { ids: readonly number[] }
}

const payload: Payload = { ok: true, nested: { ids: [1, 2] } }
const items: readonly Payload[] = [payload]
const response = Response.json(payload)

expect(response).toHaveJsonBody(payload)
expect(response).toHaveJsonBody(items)
expect(response).toHaveJsonBody(null)
expect(response).toHaveJsonBody(true)
expect(response).toHaveJsonBody(42)
expect(response).toHaveJsonBody("hello")
void toHaveJsonBody(response, payload)
void toHaveJsonBody(response, items)
void matchers.toHaveJsonBody(response, payload)
void matchers.toMatchResponse(response, { status: 200, statusText: "OK" })
void matchers.toThrowResponse(
  () => {
    throw new Error("missing")
  },
  { status: 404 },
)
const voidCallback: () => void = () => {
  throw new Error("missing")
}
void matchers.toThrowResponse(voidCallback, { status: 404 })

// @ts-expect-error -- undefined is not a top-level JSON value.
expect(response).toHaveJsonBody(undefined)
// @ts-expect-error -- bigint cannot be serialized as a JSON value.
expect(response).toHaveJsonBody(1n)

// Verify the augmentation is present without changing normal matcher return types.
const statusResult: void = expect(response).not.toHaveStatus(404)
const jsonResult: Promise<void> = expect(response).not.toHaveJsonBody(payload)
void statusResult
void jsonResult
// @ts-expect-error -- status matcher accepts numbers, not strings.
expect(response).toHaveStatus("200")
