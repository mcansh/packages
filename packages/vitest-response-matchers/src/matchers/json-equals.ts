import { isDeepStrictEqual } from "node:util"

import type { JsonValue, Matcher } from "./matcher.ts"

export function jsonEquals(
  context: ThisParameterType<Matcher> | void,
  actual: JsonValue,
  expected: JsonValue,
): boolean {
  if (context?.equals && hasAsymmetricMatcher(expected)) {
    return context.equals(actual, expected, context.customTesters)
  }

  let serializedExpected = serializeJson(expected)
  if (context?.equals) {
    return context.equals(actual, serializedExpected, context.customTesters)
  }
  return isDeepStrictEqual(actual, serializedExpected)
}

function isJsonObject(value: JsonValue): value is object {
  return Object(value) === value
}

function hasAsymmetricMatcher(
  value: JsonValue,
  seen = new WeakSet<object>(),
): boolean {
  if (!isJsonObject(value)) return false
  if (seen.has(value)) return false
  seen.add(value)
  if ("asymmetricMatch" in value && value.asymmetricMatch instanceof Function) {
    return true
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasAsymmetricMatcher(item, seen))
  }
  return Object.values(value).some((item) => hasAsymmetricMatcher(item, seen))
}

function serializeJson(value: JsonValue): JsonValue {
  let serialized = JSON.stringify(value)
  if (serialized === undefined) return value
  return JSON.parse(serialized)
}
