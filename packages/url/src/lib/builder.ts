type QueryParams = Record<string, string | number | boolean | undefined>

const protocolsWithTrailingSlash = new Set([
  "http",
  "https",
  "ftp",
  "ws",
  "wss",
  "file",
])

/**
 * @example
 * ```ts
 * import { UrlBuilder } from "@mcansh/url"
 *
 * let href = new UrlBuilder()
 *   .protocol("https")
 *   .domain("example.com")
 *   .path("search")
 *   .param("q", "red shoes")
 *   .param("page", 2)
 *   .build()
 * // href is "https://example.com/search?q=red%20shoes&page=2"
 * ```
 */
export class UrlBuilder {
  #protocolValue: string = "http"
  #domainValue: string = ""
  #pathSegments: string[] = []
  #queryParams: QueryParams = {}
  #hashValue: string = ""

  removeLeadingTrailingSlashes(input: string): string {
    while (input.startsWith("/")) {
      input = input.slice(1)
    }
    while (input.endsWith("/")) {
      input = input.slice(0, -1)
    }
    return input
  }

  protocol(protocol: string): Omit<this, "protocol"> {
    this.#protocolValue = protocol.replace(/:$/, "") // Remove trailing colon if present
    return this
  }

  domain(domain: string): Omit<this, "domain"> {
    this.#domainValue = this.removeLeadingTrailingSlashes(domain)
    return this
  }

  path(path: string): Omit<this, "path"> {
    this.#pathSegments.push(this.removeLeadingTrailingSlashes(path))
    return this
  }

  param(key: string, value: string | number | boolean | undefined): this {
    if (value !== undefined) {
      this.#queryParams[key] = value
    }
    return this
  }

  hash(hash: string): this {
    // Append hash, removing leading hashes
    this.#hashValue = this.#hashValue + `#${hash.replace(/^#+/, "")}`
    return this
  }

  username(username: string): Omit<this, "username"> {
    this.#domainValue = `${username}@${this.#domainValue}`
    return this
  }

  password(password: string): Omit<this, "password"> {
    let [username, domain] = this.#domainValue.split("@")
    this.#domainValue = `${username}:${password}@${domain}`
    return this
  }

  port(port: number): Omit<this, "port"> {
    this.#domainValue = `${this.#domainValue}:${port}`
    return this
  }

  toURL(): URL {
    let urlString = this.build()
    return new URL(urlString)
  }

  get href(): string {
    return this.build()
  }

  build(): string {
    if (!this.#domainValue) {
      throw new Error("Domain is required to build the URL.")
    }

    let path =
      this.#pathSegments.length > 0 ? `/${this.#pathSegments.join("/")}` : ""

    // Handle trailing slash for certain protocols when no path is provided
    if (
      this.#pathSegments.length === 0 &&
      protocolsWithTrailingSlash.has(this.#protocolValue)
    ) {
      path += "/"
    }

    let query = Object.keys(this.#queryParams)
      .map(
        (key) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(String(this.#queryParams[key]))}`,
      )
      .join("&")
    let queryString = query ? `?${query}` : ""
    let hashString = this.#hashValue ? this.#hashValue : ""

    return `${this.#protocolValue}://${this.#domainValue}${path}${queryString}${hashString}`
  }
}
