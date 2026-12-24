import type { JsonValue } from "./matcher.ts"

export type ComparableBody = JsonValue | string | null

export async function readComparableBody(
  response: Response,
): Promise<ComparableBody> {
  if (response.body === null) return null

  let type = response.headers.get("Content-Type") ?? ""
  if (type.includes("json")) {
    try {
      return await response.clone().json()
    } catch {
      return await response.clone().text()
    }
  }

  return await response.clone().text()
}
