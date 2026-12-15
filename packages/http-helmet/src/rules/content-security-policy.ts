import { kebabCase } from "change-case"
import type { CamelCase, KebabCasedProperties, LiteralUnion } from "type-fest"

import type { QuotedSource } from "../utils.js"
import { reservedCSPKeywords } from "../utils.js"

/** @inline */
type CspSetting = Array<LiteralUnion<QuotedSource, string> | undefined>

const sourceDirectiveNames = [
  "child-src",
  "connect-src",
  "default-src",
  "font-src",
  "frame-src",
  "img-src",
  "manifest-src",
  "media-src",
  "object-src",
  "prefetch-src",
  "script-src",
  "script-src-elem",
  "script-src-attr",
  "style-src",
  "style-src-elem",
  "style-src-attr",
  "worker-src",
  "base-uri",
  "form-action",
  "frame-ancestors",
  "navigate-to",
] as const

const sourceDirectives: ReadonlySet<string> = /* @__PURE__ */ new Set(
  sourceDirectiveNames,
)

/** @inline */
type ContentSecurityPolicyCamel = {
  [key in CamelCase<(typeof sourceDirectiveNames)[number]>]?: CspSetting
} & {
  sandbox?: CspSetting
  reportUri?: CspSetting
  reportTo?: CspSetting
  requireSriFor?: CspSetting
  requireTrustedTypesFor?: CspSetting
  trustedTypes?: CspSetting
  upgradeInsecureRequests?: boolean
}

type ContentSecurityPolicyKebab =
  KebabCasedProperties<ContentSecurityPolicyCamel>

/** @inline */
type ContentSecurityPolicy =
  | ContentSecurityPolicyCamel
  | ContentSecurityPolicyKebab

/**
 * @example
 * ```ts
 * import { type ContentSecurityPolicy, createSecureHeaders, SELF } from "@mcansh/http-helmet"
 *
 * let policy: ContentSecurityPolicy = {
 *   defaultSrc: [SELF],
 *   imgSrc: [SELF, "https://images.example.com"],
 * }
 * createSecureHeaders({ "Content-Security-Policy": policy })
 * ```
 */
export type PublicContentSecurityPolicy = Parameters<
  typeof createContentSecurityPolicy
>[0]

/**
 * @example
 * ```ts
 * import { createContentSecurityPolicy, NONE, SELF } from "@mcansh/http-helmet"
 *
 * createContentSecurityPolicy({ defaultSrc: [SELF], frameAncestors: [NONE] })
 * // "default-src 'self'; frame-ancestors 'none'"
 * ```
 */
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicyCamel,
): string
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicyKebab,
): string
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicy,
): string
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicy,
): string {
  let policy: Array<string> = []
  let seen = new Set<string>()

  for (let [inputKey, values] of Object.entries(settings)) {
    let key = kebabCase(inputKey)
    if (seen.has(key)) {
      throw new Error(
        `[createContentSecurityPolicy]: The key "${inputKey}" was specified in camelCase and kebab-case.`,
      )
    }
    seen.add(key)

    if (key === "upgrade-insecure-requests") {
      if (values) policy.unshift(key)
      continue
    }

    if (!Array.isArray(values)) {
      throw new Error(
        `[createContentSecurityPolicy]: The value of the "${key}" must be array of strings.`,
      )
    }

    let isSourceList = sourceDirectives.has(key)
    let definedValues = new Set<string>()
    for (let allowedValue of values) {
      if (allowedValue === undefined) continue
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Validate each CSP source at the public input boundary.
      if (typeof allowedValue !== "string") {
        throw new Error(
          `[createContentSecurityPolicy]: The value of the "${key}" contains a non-string, which is not supported.`,
        )
      }

      if (definedValues.has(allowedValue)) {
        throw new Error(
          `[createContentSecurityPolicy]: The value of the "${key}" contains duplicates, which it shouldn't.`,
        )
      }

      if (isSourceList && reservedCSPKeywords.has(allowedValue)) {
        throw new Error(
          `[createContentSecurityPolicy]: reserved keyword ${allowedValue} must be quoted.`,
        )
      }

      definedValues.add(allowedValue)
    }

    if (definedValues.size === 0) {
      throw new Error(
        `[createContentSecurityPolicy]: key "${key}" has no defined options`,
      )
    }

    policy.push(`${key} ${[...definedValues].join(" ")}`)
  }

  return policy.join("; ")
}
