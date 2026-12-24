/**
 * @example
 * ```ts
 * import { createSecureHeaders, type ReportingEndpoints } from "@mcansh/http-helmet"
 *
 * let endpoints: ReportingEndpoints = { csp: "/csp-reports" }
 * createSecureHeaders({ "Reporting-Endpoints": endpoints })
 * ```
 */
export type ReportingEndpoints = Record<string, string>

export type ReportablePolicy<T extends string> =
  | T
  | { value: T; reportTo: string }

export function endpointName(name: string): string {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Validate reporting endpoint names at the public input boundary.
  if (typeof name !== "string" || !/^[a-z*][a-z0-9_.*-]*$/.test(name)) {
    throw new Error(`Invalid reporting endpoint name: ${name}`)
  }
  return name
}

function isReportingUrl(value: string): boolean {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Validate reporting URLs at the public input boundary.
  if (typeof value !== "string" || !/^[\x21-\x7e]+$/.test(value)) return false

  if (value.startsWith("/")) {
    return !value.startsWith("//") && !value.startsWith("/\\")
  }

  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

export function serializeReportingEndpoints(
  endpoints: ReportingEndpoints,
): string {
  return Object.entries(endpoints)
    .map(([name, url]) => {
      if (!isReportingUrl(url)) {
        throw new Error(`Invalid URL for reporting endpoint "${name}".`)
      }
      return `${endpointName(name)}=${JSON.stringify(url)}`
    })
    .join(", ")
}

export function serializeCrossOriginPolicy(
  policy: ReportablePolicy<string>,
): string {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Distinguish a policy string from a reportable object.
  if (typeof policy === "string") return policy
  return `${policy.value}; report-to="${endpointName(policy.reportTo)}"`
}
