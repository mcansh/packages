export async function readComparableBody(response: Response): Promise<unknown> {
  if (response.body === null) return null

  let type = response.headers.get("content-type") ?? ""
  if (type.includes("json")) {
    try {
      return await response.clone().json()
    } catch {
      return await response.clone().text()
    }
  }

  return await response.clone().text()
}
