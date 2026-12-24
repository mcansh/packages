import { isDeepStrictEqual } from "node:util"

import type { expect } from "vitest"

type MatchersObject = Parameters<typeof expect.extend>[0]

export type Matcher = MatchersObject[keyof MatchersObject]

export type MatcherResult = ReturnType<Matcher>

/** @inline */
export type JsonValue =
  | null
  | boolean
  | number
  | string
  // Retain interface, readonly, and custom toJSON payloads accepted by the original object parameter.
  | object

export function matcherEquals<T>(
  context: ThisParameterType<Matcher> | void,
  actual: T,
  expected: T,
): boolean {
  if (context?.equals) {
    return context.equals(actual, expected, context.customTesters)
  }
  return isDeepStrictEqual(actual, expected)
}

export function printExpected<T>(
  context: ThisParameterType<Matcher> | void,
  expected: T,
): string {
  if (context?.utils?.printExpected) {
    return context.utils.printExpected(expected)
  }
  return JSON.stringify(expected)
}
