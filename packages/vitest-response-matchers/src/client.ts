import "vitest"
import type { JsonValue } from "./matchers/matcher"

declare namespace matchers {
  interface CustomResponseMatchers<E, R> {
    toHaveBody(): R
    toHaveCookies(cookies: Array<string>, options?: { strict?: boolean }): R
    toHaveHeader(headerName: string, expected?: string): R
    toHaveJsonBody(expected: JsonValue): Promise<void>
    toHaveStatus(status?: number): R
    toHaveStatusText(statusText?: string): R
    toHaveStrictStatusText(): R
    toHaveTextBody(expected: string | null): Promise<void>
    toMatchResponse(
      expected:
        | Response
        | {
            status: number
            statusText: string
            headers?: HeadersInit
            body?: string | null
          },
    ): Promise<void>
    toThrowResponse(expected: Response | ResponseInit): Promise<void>
  }
}

declare module "vitest" {
  interface Assertion<T = any> extends matchers.CustomResponseMatchers<
    any,
    T
  > {}
  interface AsymmetricMatchersContaining extends matchers.CustomResponseMatchers<
    any,
    any
  > {}
}
