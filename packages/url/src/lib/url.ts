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
  let explicitEmpty = new Set<string>();

  // build url
  strings.raw.forEach((string, index) => {
    let value = values[index];
    if (value == null) {
      result += string;
      return;
    }
    if (value === "") {
      let key = queryKeyBefore(string);
      if (key !== undefined) explicitEmpty.add(key);
    }
    result += string + value;
  });

  // validate url
  if (!URL.canParse(result)) {
    throw new TypeError(`Invalid URL: "${result}"`);
  }

  let url = new URL(result);
  let searchParams = new URLSearchParams();

  // Drop null and undefined. Keep an empty string when the query wrote `key=`.
  for (let [key, value] of url.searchParams.entries()) {
    if (value === "null" || value === "undefined") continue;
    if (value === "" && !explicitEmpty.has(key)) continue;
    searchParams.set(key, value);
  }

  url.search = searchParams.toString();

  return url;
}

function queryKeyBefore(chunk: string): string | undefined {
  let start = Math.max(chunk.lastIndexOf("?"), chunk.lastIndexOf("&"));
  if (start === -1) return;
  let key = chunk.slice(start + 1);
  if (!key.endsWith("=")) return;
  key = key.slice(0, -1);
  if (key === "" || /[/#]/.test(key)) return;
  return decodeURIComponent(key.replaceAll("+", " "));
}
