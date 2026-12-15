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

  // Validate relative references without resolving them against the server's origin.
  let url: URL
  try {
    url = new URL(value, "https://example.org/")
  } catch {
    return false
  }
  if (url.protocol === "https:") return true
  if (url.protocol !== "http:") return false
  let host = url.hostname.replace(/\.$/, "")
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "[::1]" ||
    /^127\.\d+\.\d+\.\d+$/.test(host)
  )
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
