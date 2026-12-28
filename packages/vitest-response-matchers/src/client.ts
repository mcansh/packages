import "vitest"
import type { JsonValue } from "./matchers/matcher"

declare namespace matchers {
  interface CustomResponseMatchers<E, R> {
    toHaveBody(): R
    toHaveCookie(cookie: string): R
    toHaveCookie(attributes: {
      name: string
      value?: string
      domain?: string
      expires?: Date
      httpOnly?: true
      maxAge?: number
      path?: string
      sameSite?: "Strict" | "Lax" | "None"
      secure?: true
    }): R
    toHaveCookies(
      cookies: Array<
        | string
        | {
            name: string
            value?: string
            domain?: string
            expires?: Date
            httpOnly?: true
            maxAge?: number
            path?: string
            sameSite?: "Strict" | "Lax" | "None"
            secure?: true
          }
      >,
      options?: { strict?: boolean },
    ): R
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
  interface Assertion<
    R extends void | Promise<void> = void,
    T = unknown,
  > extends matchers.CustomResponseMatchers<any, R> {}
  interface AsymmetricMatchersContaining extends matchers.CustomResponseMatchers<
    any,
    any
  > {}
}
