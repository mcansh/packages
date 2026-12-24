import { kebabCase } from "change-case"
import type { LiteralUnion } from "type-fest"

import { endpointName } from "./reporting.js"

/** @inline */
type KnownPermissions = LiteralUnion<
  | "accelerometer"
  | "ambientLightSensor"
  | "autoplay"
  | "battery"
  | "camera"
  | "displayCapture"
  | "documentDomain"
  | "encryptedMedia"
  | "executionWhileNotRendered"
  | "executionWhileOutOfViewport"
  | "fullscreen"
  | "gamepad"
  | "geolocation"
  | "gyroscope"
  | "interestCohort"
  | "layoutAnimations"
  | "legacyImageFormats"
  | "magnetometer"
  | "microphone"
  | "midi"
  | "navigationOverride"
  | "oversizedImages"
  | "payment"
  | "pictureInPicture"
  | "publickeyCredentialsGet"
  | "speakerSelection"
  | "syncXhr"
  | "unoptimizedImages"
  | "unsizedMedia"
  | "usb"
  | "screenWakeLock"
  | "webShare"
  | "xrSpatialTracking",
  string
>

/**
 * @example
 * ```ts
 * import { createSecureHeaders, type PermissionsPolicy } from "@mcansh/http-helmet"
 *
 * let features: PermissionsPolicy = {
 *   camera: [],
 *   fullscreen: ["self"],
 *   microphone: { allowlist: [], reportTo: "isolation" },
 * }
 * createSecureHeaders({
 *   "Permissions-Policy": features,
 *   "Reporting-Endpoints": { isolation: "/reports" },
 * })
 * ```
 */
export type PermissionsPolicy = {
  [key in KnownPermissions]?:
    | Array<string>
    | { allowlist: Array<string>; reportTo: string }
}

const reservedPermissionKeywords = new Set(["self", "*"])

/**
 * @example
 * ```ts
 * import { createPermissionsPolicy } from "@mcansh/http-helmet"
 *
 * createPermissionsPolicy({
 *   camera: [],
 *   geolocation: ["self"],
 *   microphone: { allowlist: [], reportTo: "isolation" },
 * })
 * // "camera=(), geolocation=(self), microphone=();report-to=isolation"
 * ```
 */
export function createPermissionsPolicy(features: PermissionsPolicy): string {
  let seen = new Set<string>()
  return Object.entries(features)
    .map(([key, feature]) => {
      let featureKeyDashed = kebabCase(key)
      if (seen.has(featureKeyDashed)) {
        throw new Error(
          `[createPermissionsPolicy]: duplicate feature "${featureKeyDashed}".`,
        )
      }
      seen.add(featureKeyDashed)
      let featureValues = Array.isArray(feature) ? feature : feature?.allowlist
      if (!Array.isArray(featureValues)) {
        throw new Error(
          `[createPermissionsPolicy]: The value of the "${key}" feature must be array of strings.`,
        )
      }

      let allowedValuesSeen: Set<string> = new Set()

      for (let allowedValue of featureValues) {
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Validate each policy value at the public input boundary.
        if (typeof allowedValue !== "string") {
          throw new Error(
            `[createPermissionsPolicy]: The value of "${key}" contains a non-string, which is not supported.`,
          )
        }

        if (allowedValuesSeen.has(allowedValue)) {
          throw new Error(
            `[createPermissionsPolicy]: The value of "${key}" contains duplicates, which it shouldn't.`,
          )
        }

        if (allowedValue === "'self'") {
          throw new Error(
            `[createPermissionsPolicy]: self must not be quoted for "${key}".`,
          )
        }

        allowedValuesSeen.add(allowedValue)
      }

      if (featureValues.length > 1 && allowedValuesSeen.has("*")) {
        throw new Error(
          `[createPermissionsPolicy]: The value of the "${key}" feature cannot contain * and other values.`,
        )
      }

      let featureValuesUnion = featureValues
        .map((value) => {
          if (reservedPermissionKeywords.has(value)) {
            return value
          }

          return JSON.stringify(value)
        })
        .join(" ")

      let allowlist =
        featureValuesUnion === "*" ? "*" : `(${featureValuesUnion})`
      let parameter =
        feature && !Array.isArray(feature)
          ? `;report-to=${endpointName(feature.reportTo)}`
          : ""
      return `${featureKeyDashed}=${allowlist}${parameter}`
    })
    .join(", ")
}
