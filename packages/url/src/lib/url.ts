/**
 * Converts template strings and values into a URL string, omitting nullish query values and the strings "null" and "undefined".
 */
export function urlString(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): string {
  return url(strings, ...values).toString();
}

/**
 * Converts template strings and values into a URL object, omitting nullish query values and the strings "null" and "undefined".
 */
export function url(
  strings: TemplateStringsArray | string,
  ...values: Array<unknown>
): URL {
  if (typeof strings === "string") {
    throw new TypeError(`function must be used as template string`);
  }

  let result = "";
  const nullishOffsets = new Set<number>();
  for (const [index, literal] of strings.raw.entries()) {
    result += literal;
    if (index === values.length) break;
    const value = values[index];
    if (value == null) {
      nullishOffsets.add(result.length);
    } else {
      result += value;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(omitNullishEntries(result, nullishOffsets));
  } catch {
    throw new TypeError(`Invalid URL: "${result}"`);
  }

  const params = new URLSearchParams();
  for (const [key, value] of parsed.searchParams) {
    if (value !== "null" && value !== "undefined") {
      params.set(key, value);
    }
  }
  parsed.search = params.toString();
  return parsed;
}

function omitNullishEntries(input: string, offsets: Set<number>): string {
  if (offsets.size === 0) return input;
  const start = input.indexOf("?") + 1;
  const hash = input.indexOf("#");
  const end = hash === -1 ? input.length : hash;
  if (start === 0 || start >= end) return input;

  let offset = start;
  const entries = input.slice(start, end).split("&");
  const kept = entries.filter((entry) => {
    const missing = offsets.has(offset + entry.length);
    offset += entry.length + 1;
    if (!missing) return true;
    const equals = entry.indexOf("=");
    return equals !== -1 && equals < entry.length - 1;
  });
  return input.slice(0, start) + kept.join("&") + input.slice(end);
}
