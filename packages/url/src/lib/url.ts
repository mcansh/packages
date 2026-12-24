/**
 * Converts template strings and values into a URL string, removing any undefined or null values.
 *
 * @param {TemplateStringsArray | string} strings - The template strings or a single string.
 * @param {...unknown} values - The values to be interpolated into the template strings.
 * @returns {string} The resulting URL string.
 *
 * @example
 * ```ts
 * import { urlString } from "@mcansh/url"
 *
 * let filter = undefined
 * let href = urlString`https://example.com/search?q=${"red shoes"}&filter=${filter}`
 * // href is "https://example.com/search?q=red+shoes"
 * ```
 */
export function urlString(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): string {
  return url(strings, ...values).toString()
}

/**
 * Converts template strings and values into a URL object, removing any undefined or null values.
 *
 * @param {TemplateStringsArray | string} strings - The template strings or a single string.
 * @param {...unknown} values - The values to be interpolated into the template strings.
 * @returns {URL} The resulting URL.
 *
 * @example
 * ```ts
 * import { url } from "@mcansh/url"
 *
 * let userId = 42
 * let profile = url`https://example.com/users/${userId}`
 * profile.searchParams.set("tab", "posts")
 * // profile.href is "https://example.com/users/42?tab=posts"
 * ```
 */
export function url(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): URL {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Reject ordinary calls at the tagged-template input boundary.
  if (typeof strings === "string") {
    throw new TypeError(`function must be used as template string`)
  }

  let result = ""

  // build url
  strings.raw.forEach((string, index) => {
    let value = values[index]
    result += value ? string + value : string
  })

  // validate url
  if (!URL.canParse(result)) {
    throw new TypeError(`Invalid URL: "${result}"`)
  }

  let url = new URL(result)
  let searchParams = new URLSearchParams()

  // loop over search params and add only if there is a value
  for (let [key, value] of url.searchParams.entries()) {
    if (value && !["null", "undefined"].includes(value)) {
      searchParams.set(key, value)
    }
  }

  url.search = searchParams.toString()

  return url
}
