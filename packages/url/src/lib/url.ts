/**
 * Converts template strings and values into a URL string, removing null or undefined values.
 */
export function urlString(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): string {
  return url(strings, ...values).toString();
}

/**
 * Converts template strings and values into a URL object, removing null or undefined values.
 */
export function url(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): URL {
  if (typeof strings === "string") {
    throw new TypeError(`function must be used as template string`);
  }

  let result = "";
  // Null and undefined leave an empty query slot, including when the key was
  // interpolated earlier or the template has no `=`. An intentional "" looks the same.
  let nullishQueryKeys = new Map<string, number>();

  for (let [index, literal] of strings.raw.entries()) {
    let hasHole = index < values.length;
    let value = values[index];

    if (hasHole && value == null) {
      let key = queryKeyBeforeHole(result + literal);
      if (key !== undefined) {
        nullishQueryKeys.set(key, (nullishQueryKeys.get(key) ?? 0) + 1);
      }
      result += literal;
      continue;
    }

    result += hasHole ? literal + value : literal;
  }

  if (!URL.canParse(result)) {
    throw new TypeError(`Invalid URL: "${result}"`);
  }

  let url = new URL(result);
  let searchParams = new URLSearchParams();

  for (let [key, value] of url.searchParams.entries()) {
    if (value === "") {
      let remaining = nullishQueryKeys.get(key) ?? 0;
      if (remaining > 0) {
        nullishQueryKeys.set(key, remaining - 1);
        continue;
      }
    }
    if (["null", "undefined"].includes(value)) {
      continue;
    }
    searchParams.set(key, value);
  }

  url.search = searchParams.toString();

  return url;
}

function queryKeyBeforeHole(accumulated: string): string | undefined {
  let match = /[?&]([^?&#=]*)=?$/.exec(accumulated);
  if (!match) return undefined;
  let key = match[1] ?? "";
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
}
