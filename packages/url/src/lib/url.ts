/**
 * Converts template strings and values into a URL string, removing any undefined or null values.
 *
 * @param {TemplateStringsArray | string} strings - The template strings or a single string.
 * @param {...unknown} values - The values to be interpolated into the template strings.
 * @returns {string} The resulting URL string.
 */
export function urlString(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): string {
  return url(strings, ...values).toString();
}

/**
 * Converts template strings and values into a URL object, removing any undefined or null values.
 *
 * @param {TemplateStringsArray | string} strings - The template strings or a single string.
 * @param {...unknown} values - The values to be interpolated into the template strings.
 * @returns {URL} The resulting URL.
 */
export function url(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): URL {
  if (typeof strings === "string") {
    throw new TypeError(`function must be used as template string`);
  }

  let result = "";
  let emptyInterpolations = new Set<number>();

  strings.raw.forEach((string, index) => {
    result += string;
    let value = values[index];
    if (value === "") emptyInterpolations.add(result.length);
    if (value != null) result += value;
  });

  // validate url
  if (!URL.canParse(result)) {
    throw new TypeError(`Invalid URL: "${result}"`);
  }

  let url = new URL(result);
  if (!url.search) {
    url.search = "";
    return url;
  }

  let searchParams = new URLSearchParams();

  let queryStart = result.indexOf("?") + 1;
  let fragmentStart = result.indexOf("#", queryStart);
  let rawFields = result
    .slice(queryStart, fragmentStart === -1 ? undefined : fragmentStart)
    .split("&");
  let fields = url.search.slice(1).split("&");
  let entries = url.searchParams.entries();
  let offset = queryStart;

  // URL preserves `&` boundaries, while URLSearchParams skips empty fields.
  for (let [index, rawField] of rawFields.entries()) {
    let fieldStart = offset;
    offset += rawField.length + 1;
    if (!fields[index]) continue;

    let entry = entries.next();
    if (entry.done) break;
    let [key, value] = entry.value;
    if (value === "null" || value === "undefined") continue;
    if (value === "") {
      let separator = rawField.indexOf("=");
      if (separator === -1) continue;

      let position = fieldStart + separator + 1;
      while (position < offset && !emptyInterpolations.has(position)) {
        position++;
      }
      if (position === offset) continue;
    }
    searchParams.set(key, value);
  }

  url.search = searchParams.toString();

  return url;
}
