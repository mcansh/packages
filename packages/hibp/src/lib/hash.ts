export async function createHash(input: string): Promise<string> {
  let digest = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(input),
  )

  let hexBytes = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )

  return hexBytes.join("").toUpperCase()
}
