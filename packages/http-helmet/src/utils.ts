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

const quotedKeywords = [
  SELF,
  NONE,
  UNSAFE_INLINE,
  UNSAFE_EVAL,
  WASM_UNSAFE_EVAL,
  UNSAFE_HASHES,
  STRICT_DYNAMIC,
  REPORT_SAMPLE,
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

export function mergeHeaders(...sources: HeadersInit[]): Headers {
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
      } else if (lowerKey === "set-cookie") {
        result.append(key, value);
      } else {
        result.set(key, value);
      }
    }
  }

  return new Headers(result);
}

export function createNonce(): string {
  let uuid = crypto.randomUUID();
  // SAFETY: This standard method is optional on older runtimes and checked before calling.
  let toBase64 = (
    Uint8Array.prototype as Uint8Array & { toBase64?: () => string }
  ).toBase64;

  return typeof toBase64 === "function"
    ? toBase64.call(new TextEncoder().encode(uuid))
    : btoa(uuid);
}

export function removeInsecureHeaders(responseHeaders: HeadersInit): Headers {
  const headers = new Headers(responseHeaders);

  for (const key of removalHeaders) {
    headers.delete(key);
  }

  return headers;
}
