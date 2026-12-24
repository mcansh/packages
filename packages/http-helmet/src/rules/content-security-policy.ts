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
  /** Experimental WebRTC connection policy. */
  webrtc?: CspSetting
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
 * createContentSecurityPolicy({
 *   defaultSrc: [SELF],
 *   frameAncestors: [NONE],
 *   reportTo: ["csp"],
 *   sandbox: [],
 * })
 * // "sandbox; default-src 'self'; frame-ancestors 'none'; report-to csp"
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

    if (key === "sandbox" && values.length === 0) {
      policy.push(key)
      continue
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

      if (isSourceList && reservedCSPKeywords.has(allowedValue.toLowerCase())) {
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

    let tokens = [...definedValues]
    if (
      (isSourceList || key === "trusted-types") &&
      tokens.length > 1 &&
      tokens.some((token) => token.toLowerCase() === "'none'")
    ) {
      throw new Error(
        `[createContentSecurityPolicy]: 'none' must appear alone in "${key}".`,
      )
    }
    validateDirective(key, tokens)
    policy.push(`${key} ${tokens.join(" ")}`)
  }

  return policy.join("; ")
}

function validateDirective(key: string, tokens: Array<string>) {
  let [value] = tokens
  switch (key) {
    case "report-to":
      if (
        tokens.length !== 1 ||
        !value ||
        !/^[!#$%&'*+.^_`|~A-Za-z0-9-]+$/.test(value)
      ) {
        throw new Error("report-to requires one reporting endpoint token.")
      }
      break
    case "require-trusted-types-for":
      if (tokens.length !== 1 || value !== "'script'") {
        throw new Error("require-trusted-types-for requires 'script'.")
      }
      break
    case "trusted-types":
      for (let token of tokens) {
        if (
          !/^(?:[a-zA-Z0-9#=_/@.%-]+|\*|'allow-duplicates'|'none')$/.test(token)
        ) {
          throw new Error(`Invalid trusted-types policy name: ${token}`)
        }
      }
      break
    case "webrtc":
      if (tokens.length !== 1 || (value !== "'allow'" && value !== "'block'")) {
        throw new Error("webrtc requires 'allow' or 'block'.")
      }
  }
}
