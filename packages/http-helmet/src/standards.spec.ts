import {
  createSecureHeaders,
  createContentSecurityPolicy as csp,
  createStrictTransportSecurity as hsts,
  mergeHeaders,
  NONE,
  REPORT_SHA256,
  REPORT_SHA384,
  REPORT_SHA512,
  SELF,
  TRUSTED_TYPES_EVAL,
  UNSAFE_ALLOW_REDIRECTS,
  UNSAFE_WEBTRANSPORT_HASHES,
} from "#src/index.js";
import { describe, expect, it } from "vitest";

describe("CSP directive grammar", () => {
  it("allows a bare sandbox without turning missing source values into a policy", () => {
    expect(csp({ sandbox: [], defaultSrc: [SELF] })).toBe(
      "sandbox; default-src 'self'",
    );
    expect(() => csp({ defaultSrc: [undefined] })).toThrow(
      "no defined options",
    );
  });
  it("accepts a single reporting token after removing undefined values", () => {
    expect(csp({ reportTo: [undefined, "csp"] })).toBe("report-to csp");
    for (const values of [["one", "two"], ["a b"], ["a,b"], [""]]) {
      expect(() => csp({ "report-to": values })).toThrow("report-to");
    }
  });
  it("rejects conflicting none expressions in either order", () => {
    for (const values of [
      [NONE, SELF],
      [SELF, NONE],
      ["'NONE'", SELF],
    ]) {
      expect(() => csp({ scriptSrc: values })).toThrow("none");
    }
    expect(csp({ scriptSrc: [undefined, NONE] })).toBe("script-src 'none'");
  });
  it("checks Trusted Types sink groups and policy names independently", () => {
    expect(
      csp({
        requireTrustedTypesFor: ["'script'"],
        trustedTypes: ["app#v1", "'allow-duplicates'"],
      }),
    ).toBe(
      "require-trusted-types-for 'script'; trusted-types app#v1 'allow-duplicates'",
    );
    expect(csp({ trustedTypes: ["*"] })).toBe("trusted-types *");
    expect(() => csp({ "require-trusted-types-for": ["script"] })).toThrow(
      "require-trusted-types-for",
    );
    for (const values of [["'self'"], ["two names"], [NONE, "app"]]) {
      expect(() => csp({ trustedTypes: values })).toThrow("trusted-types");
    }
  });
  it("serializes WebRTC as a single quoted decision", () => {
    expect(csp({ webrtc: ["'allow'"] })).toBe("webrtc 'allow'");
    expect(csp({ webrtc: ["'block'"] })).toBe("webrtc 'block'");
    expect(() => csp({ webrtc: ["allow"] })).toThrow("webrtc");
    expect(() => csp({ webrtc: ["'block'", "'allow'"] })).toThrow("webrtc");
  });
  it("supports draft source keywords", () => {
    const values = [
      TRUSTED_TYPES_EVAL,
      UNSAFE_ALLOW_REDIRECTS,
      REPORT_SHA256,
      REPORT_SHA384,
      REPORT_SHA512,
      UNSAFE_WEBTRANSPORT_HASHES,
    ];
    expect(csp({ scriptSrc: values })).toBe(
      "script-src 'trusted-types-eval' 'unsafe-allow-redirects' 'report-sha256' 'report-sha384' 'report-sha512' 'unsafe-webtransport-hashes'",
    );
    for (const value of values)
      expect(() => csp({ scriptSrc: [value.slice(1, -1)] })).toThrow(
        "must be quoted",
      );
  });
});

describe("transport and permissions", () => {
  it.each([-1, 1.5, NaN, Infinity, 1e21])(
    "rejects invalid max-age %s",
    (maxAge) => {
      expect(() => hsts({ maxAge })).toThrow("maxAge");
    },
  );
  it("keeps zero and only preloads on request", () => {
    expect(hsts({ maxAge: 0 })).toBe("max-age=0");
    expect(
      hsts({ maxAge: 31536000, includeSubDomains: true, preload: true }),
    ).toBe("max-age=31536000; includeSubDomains; preload");
  });
  it("rejects duplicate normalized permissions", () => {
    expect(() =>
      createSecureHeaders({
        "Permissions-Policy": {
          displayCapture: [],
          "display-capture": ["self"],
        },
      }),
    ).toThrow("display-capture");
  });
});

describe("reporting and fallback policies", () => {
  it("serializes enforced and report-only policies with their own endpoint parameters", () => {
    const headers = createSecureHeaders({
      "Reporting-Endpoints": {
        main: "https://example.com/report",
        test: "/test",
      },
      "Cross-Origin-Opener-Policy": { value: "same-origin", reportTo: "main" },
      "Cross-Origin-Opener-Policy-Report-Only": "noopener-allow-popups",
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Embedder-Policy-Report-Only": {
        value: "credentialless",
        reportTo: "test",
      },
      "Permissions-Policy": { camera: [] },
      "Permissions-Policy-Report-Only": {
        camera: { allowlist: ["self"], reportTo: "test" },
        microphone: { allowlist: [], reportTo: "main" },
      },
      "Referrer-Policy": ["no-referrer", "strict-origin-when-cross-origin"],
    });
    expect(headers.get("Reporting-Endpoints")).toBe(
      'main="https://example.com/report", test="/test"',
    );
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe(
      'same-origin; report-to="main"',
    );
    expect(headers.get("Cross-Origin-Opener-Policy-Report-Only")).toBe(
      "noopener-allow-popups",
    );
    expect(headers.get("Cross-Origin-Embedder-Policy")).toBe("require-corp");
    expect(headers.get("Cross-Origin-Embedder-Policy-Report-Only")).toBe(
      'credentialless; report-to="test"',
    );
    expect(headers.get("Permissions-Policy")).toBe("camera=()");
    expect(headers.get("Permissions-Policy-Report-Only")).toBe(
      "camera=(self);report-to=test, microphone=();report-to=main",
    );
    expect(headers.get("Referrer-Policy")).toBe(
      "no-referrer, strict-origin-when-cross-origin",
    );
  });
  it.each(["", "UPPER", "1foo", "a b", "a,b"])(
    "rejects invalid endpoint keys %s",
    (key) => {
      expect(() =>
        createSecureHeaders({ "Reporting-Endpoints": { [key]: "/reports" } }),
      ).toThrow("endpoint");
    },
  );
  it.each([
    "http://example.com/reports",
    "http://localhost:8080/test",
    "http://127.0.0.1/reports",
    "http://[::1]/reports",
    "reports",
    "//example.com/reports",
    "/\\example.com/reports",
    "data:text/plain,hello",
    "https://",
    "/reports\n",
  ])("rejects invalid reporting URL %s", (url) => {
    expect(() =>
      createSecureHeaders({ "Reporting-Endpoints": { test: url } }),
    ).toThrow("Invalid URL");
  });
  it.each(["https://localhost:8080/test", "/reports?policy=csp", "/"])(
    "allows HTTPS or same-origin reporting URL %s",
    (url) => {
      expect(
        createSecureHeaders({ "Reporting-Endpoints": { test: url } }).get(
          "Reporting-Endpoints",
        ),
      ).toBe(`test="${url}"`);
    },
  );
  it("rejects an empty fallback list", () => {
    expect(() => createSecureHeaders({ "Referrer-Policy": [] })).toThrow(
      "Referrer-Policy",
    );
  });
  it("rejects invalid reporting parameters", () => {
    expect(() =>
      createSecureHeaders({
        "Permissions-Policy": {
          camera: { allowlist: ["*"], reportTo: "bad name" },
        },
      }),
    ).toThrow("endpoint");
    expect(() =>
      createSecureHeaders({
        "Cross-Origin-Embedder-Policy": {
          value: "require-corp",
          reportTo: "bad name",
        },
      }),
    ).toThrow("endpoint");
  });
  it("appends both CSP fields only when requested", () => {
    const first = {
      "Content-Security-Policy": "default-src 'self'",
      "Content-Security-Policy-Report-Only": "object-src 'none'",
      "X-Frame-Options": "DENY",
      "Set-Cookie": "a=1",
    };
    const second = {
      "content-security-policy": "img-src https:",
      "content-security-policy-report-only": "script-src 'self'",
      "X-Frame-Options": "SAMEORIGIN",
      "Set-Cookie": "b=2",
    };
    const headers = mergeHeaders.withOptions(
      { appendCsp: true },
      first,
      second,
    );
    expect(headers.get("Content-Security-Policy")).toBe(
      "default-src 'self', img-src https:",
    );
    expect(headers.get("Content-Security-Policy-Report-Only")).toBe(
      "object-src 'none', script-src 'self'",
    );
    expect(headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(headers.getSetCookie()).toEqual(["a=1", "b=2"]);
    expect(mergeHeaders(first, second).get("Content-Security-Policy")).toBe(
      "img-src https:",
    );
  });
});
