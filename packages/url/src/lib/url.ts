export interface UrlOptions {
  /** Omit bare query flags and empty strings. Defaults to true. */
  omitEmptyValues?: boolean;
}

type UrlTag<T> = (strings: TemplateStringsArray, ...values: unknown[]) => T;

/** Build a URL string directly or configure a reusable template tag. */
export const urlString = /* @__PURE__ */ createTag((parsed) => parsed.href);

/** Build a URL directly or configure a reusable template tag. */
export const url = /* @__PURE__ */ createTag((parsed) => parsed);

function createTag<T>(format: (parsed: URL) => T) {
  function tag(options: UrlOptions): UrlTag<T>;
  function tag(strings: TemplateStringsArray | string, ...values: unknown[]): T;
  function tag(
    input: TemplateStringsArray | string | UrlOptions,
    ...values: unknown[]
  ) {
    if (typeof input === "string") {
      throw new TypeError("function must be used as template string");
    }
    if ("raw" in input) {
      return format(parse(input, values));
    }
    const { omitEmptyValues } = input;
    return (strings: TemplateStringsArray, ...values: unknown[]) =>
      format(parse(strings, values, omitEmptyValues));
  }
  return tag;
}

function parse(
  strings: TemplateStringsArray,
  values: unknown[],
  omitEmptyValues = true,
): URL {
  let result = "";
  const nullishOffsets = new Set<number>();
  for (const [index, literal] of strings.raw.entries()) {
    result += literal;
    if (index === values.length) break;
    const value = values[index];
    if (value == null) {
      if (!omitEmptyValues) nullishOffsets.add(result.length);
    } else {
      result += value;
    }
  }

  let parsed: URL;
  try {
    // Removing a trailing nullish entry can leave a value's final space at the
    // end of the string, where new URL() would trim it.
    parsed = new URL(
      preserveTrailingSpace(omitNullishEntries(result, nullishOffsets), result),
    );
  } catch {
    throw new TypeError(`Invalid URL: "${result}"`);
  }

  const params = new URLSearchParams();
  for (const [key, value] of parsed.searchParams) {
    if (omitEmptyValues && value === "") continue;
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

function isTrimmedOnlyAtEnds(code: number): boolean {
  return code <= 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d;
}

function preserveTrailingSpace(omitted: string, original: string): string {
  if (omitted === original) return omitted;
  let end = omitted.length;
  while (end > 0 && isTrimmedOnlyAtEnds(omitted.charCodeAt(end - 1))) end--;
  if (end === omitted.length) return omitted;
  let encoded = "";
  for (let index = end; index < omitted.length; index++) {
    encoded += `%${omitted.charCodeAt(index).toString(16).toUpperCase().padStart(2, "0")}`;
  }
  return omitted.slice(0, end) + encoded;
}
