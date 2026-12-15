import { kebabCase } from "change-case";
import type { CamelCase, KebabCasedProperties, LiteralUnion } from "type-fest";
import type { QuotedSource } from "../utils.js";
import { reservedCSPKeywords } from "../utils.js";

type CspSetting = Array<LiteralUnion<QuotedSource, string> | undefined>;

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
] as const;

const sourceDirectives: ReadonlySet<string> = /* @__PURE__ */ new Set(
  sourceDirectiveNames,
);

type ContentSecurityPolicyCamel = {
  [key in CamelCase<(typeof sourceDirectiveNames)[number]>]?: CspSetting;
} & {
  sandbox?: CspSetting;
  reportUri?: CspSetting;
  reportTo?: CspSetting;
  requireSriFor?: CspSetting;
  requireTrustedTypesFor?: CspSetting;
  trustedTypes?: CspSetting;
  upgradeInsecureRequests?: boolean;
};

type ContentSecurityPolicyKebab =
  KebabCasedProperties<ContentSecurityPolicyCamel>;

type ContentSecurityPolicy =
  | ContentSecurityPolicyCamel
  | ContentSecurityPolicyKebab;

export type PublicContentSecurityPolicy = Parameters<
  typeof createContentSecurityPolicy
>[0];

export function createContentSecurityPolicy(
  settings: ContentSecurityPolicyCamel,
): string;
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicyKebab,
): string;
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicy,
): string;
export function createContentSecurityPolicy(
  settings: ContentSecurityPolicy,
): string {
  const policy: string[] = [];
  const seen = new Set<string>();

  for (const [inputKey, values] of Object.entries(settings)) {
    const key = kebabCase(inputKey);
    if (seen.has(key)) {
      throw new Error(
        `[createContentSecurityPolicy]: The key "${inputKey}" was specified in camelCase and kebab-case.`,
      );
    }
    seen.add(key);

    if (key === "upgrade-insecure-requests") {
      if (values) policy.unshift(key);
      continue;
    }

    if (!Array.isArray(values)) {
      throw new Error(
        `[createContentSecurityPolicy]: The value of the "${key}" must be array of strings.`,
      );
    }

    const isSourceList = sourceDirectives.has(key);
    const definedValues = new Set<string>();
    for (const allowedValue of values) {
      if (allowedValue === undefined) continue;
      if (typeof allowedValue !== "string") {
        throw new Error(
          `[createContentSecurityPolicy]: The value of the "${key}" contains a non-string, which is not supported.`,
        );
      }

      if (definedValues.has(allowedValue)) {
        throw new Error(
          `[createContentSecurityPolicy]: The value of the "${key}" contains duplicates, which it shouldn't.`,
        );
      }

      if (isSourceList && reservedCSPKeywords.has(allowedValue)) {
        throw new Error(
          `[createContentSecurityPolicy]: reserved keyword ${allowedValue} must be quoted.`,
        );
      }

      definedValues.add(allowedValue);
    }

    if (definedValues.size === 0) {
      throw new Error(
        `[createContentSecurityPolicy]: key "${key}" has no defined options`,
      );
    }

    policy.push(`${key} ${[...definedValues].join(" ")}`);
  }

  return policy.join("; ");
}
