import { removalHeaders } from "./removal-headers.js";

type Algorithm = "sha256" | "sha384" | "sha512";

type HashSource = `'${Algorithm}-${string}'`;

export const SELF = "'self'";
export const NONE = "'none'";
export const UNSAFE_INLINE = "'unsafe-inline'";
export const UNSAFE_EVAL = "'unsafe-eval'";
export const WASM_UNSAFE_EVAL = "'wasm-unsafe-eval'";
export const UNSAFE_HASHES = "'unsafe-hashes'";
export const STRICT_DYNAMIC = "'strict-dynamic'";
export const REPORT_SAMPLE = "'report-sample'";

export const TRUSTED_TYPES_EVAL = "'trusted-types-eval'";
export const UNSAFE_ALLOW_REDIRECTS = "'unsafe-allow-redirects'";
export const REPORT_SHA256 = "'report-sha256'";
export const REPORT_SHA384 = "'report-sha384'";
export const REPORT_SHA512 = "'report-sha512'";
export const UNSAFE_WEBTRANSPORT_HASHES = "'unsafe-webtransport-hashes'";

const quotedKeywords = [
  SELF,
  NONE,
  UNSAFE_INLINE,
  UNSAFE_EVAL,
  WASM_UNSAFE_EVAL,
  UNSAFE_HASHES,
  STRICT_DYNAMIC,
  REPORT_SAMPLE,
  TRUSTED_TYPES_EVAL,
  UNSAFE_ALLOW_REDIRECTS,
  REPORT_SHA256,
  REPORT_SHA384,
  REPORT_SHA512,
  UNSAFE_WEBTRANSPORT_HASHES,
] as const;

export type QuotedSource =
  | (typeof quotedKeywords)[number]
  | ReturnType<typeof NONCE>
  | HashSource;

export const reservedCSPKeywords: ReadonlySet<string> = /* @__PURE__ */ new Set(
  /* @__PURE__ */ quotedKeywords.map((keyword) => keyword.slice(1, -1)),
);

export function NONCE(nonce: string): `'nonce-${string}'` {
  return `'nonce-${nonce}'`;
}
export function HASH(algorithm: Algorithm, hash: string): HashSource {
  return `'${algorithm}-${hash}'`;
}

function isObject(value: unknown) {
  return value !== null && typeof value === "object";
}

export type MergeHeadersOptions = {
  /** Preserve each enforced and report-only CSP instead of replacing earlier policies. */
  appendCsp?: boolean;
};

export const mergeHeaders = /* @__PURE__ */ Object.assign(
  (...sources: HeadersInit[]) => mergeHeadersWithOptions({}, ...sources),
  { withOptions: mergeHeadersWithOptions },
);

function mergeHeadersWithOptions(
  { appendCsp }: MergeHeadersOptions,
  ...sources: HeadersInit[]
): Headers {
  let result = new Headers();

  for (let source of sources) {
    if (!isObject(source)) {
      throw new TypeError("All arguments must be of type object");
    }

    let headers = new Headers(source);

    for (let [key, value] of headers.entries()) {
      let lowerKey = key.toLowerCase();
      if (value === undefined || value === "undefined") {
        result.delete(key);
      } else if (
        lowerKey === "set-cookie" ||
        (appendCsp &&
          (lowerKey === "content-security-policy" ||
            lowerKey === "content-security-policy-report-only"))
      ) {
        result.append(key, value);
      } else {
        result.set(key, value);
      }
    }
  }

  return new Headers(result);
}

export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  if ("toBase64" in bytes && typeof bytes.toBase64 === "function") {
    return bytes.toBase64();
  }
  return btoa(String.fromCharCode(...bytes));
}

export function removeInsecureHeaders(responseHeaders: HeadersInit): Headers {
  const headers = new Headers(responseHeaders);

  for (const key of removalHeaders) {
    headers.delete(key);
  }

  return headers;
}
