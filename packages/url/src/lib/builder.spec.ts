import { describe, expect, it } from "vitest";
import { UrlBuilder } from "./builder.js";

describe("UrlBuilder", () => {
  it("should build a basic URL", () => {
    const builder = new UrlBuilder();
    const url = builder.protocol("https").domain("example.com").build();
    expect(url).toBe("https://example.com/");
  });

  it("should build a URL with path", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .path("/test")
      .build();
    expect(url).toBe("https://example.com/test");
  });

  it("should build a URL with query parameters", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .param("key", "value")
      .build();
    expect(url).toBe("https://example.com/?key=value");
  });

  it.each([
    [undefined, "?q=x&n=0&ok=false"],
    [true, "?q=x&n=0&ok=false"],
    [false, "?q=&flag=&n=0&ok=false"],
  ] as const)(
    "handles empty params with omitEmptyValues=%s",
    (omitEmptyValues, expected) => {
      const builder =
        omitEmptyValues === undefined
          ? new UrlBuilder()
          : new UrlBuilder({ omitEmptyValues });
      const result = builder
        .domain("example.com")
        .param("q", "x")
        .param("q", "")
        .param("flag", "")
        .param("n", 0)
        .param("ok", false)
        .param("missing", undefined)
        .toURL();
      expect(result.search).toBe(expected);
    },
  );

  it("should build a URL with hash", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .hash("section")
      .build();
    expect(url).toBe("https://example.com/#section");
  });

  it("should build a URL with multiple hashes", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .hash("section")
      .hash("another")
      .build();
    expect(url).toBe("https://example.com/#section#another");
  });

  it("should build a URL with username and password", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .username("user")
      .password("pass")
      .build();
    expect(url).toBe("https://user:pass@example.com/");
  });

  it("builds the same authority in every setter order", () => {
    const setters = [
      (builder: UrlBuilder) => builder.protocol("https"),
      (builder: UrlBuilder) => builder.domain("example.com"),
      (builder: UrlBuilder) => builder.username("user"),
      (builder: UrlBuilder) => builder.password("pass"),
      (builder: UrlBuilder) => builder.port(8080),
    ];
    const expected = "https://user:pass@example.com:8080/";

    for (const order of permutations(setters)) {
      const builder = new UrlBuilder();
      for (const set of order) set(builder);
      expect(builder.build()).toBe(expected);
      expect(builder.href).toBe(expected);
      expect(builder.toURL().href).toBe(expected);
    }
  });

  it.each(["a/b", "a:b", "a@b", "a?b", "a#b", "a%b", "a\\b", "a b", "café"])(
    "round-trips credentials containing %s without changing the host",
    (value) => {
      const url = new UrlBuilder()
        .username(value)
        .password(value)
        .domain("example.com")
        .port(8080)
        .toURL();

      expect(url.host).toBe("example.com:8080");
      expect(decodeURIComponent(url.username)).toBe(value);
      expect(decodeURIComponent(url.password)).toBe(value);
    },
  );

  it("replaces an unpaired surrogate in credentials instead of throwing", () => {
    const url = new UrlBuilder()
      .username("\uD800")
      .password("\uD800")
      .domain("example.com")
      .toURL();
    expect(url.username).toBe("%EF%BF%BD");
    expect(url.password).toBe("%EF%BF%BD");
    expect(url.host).toBe("example.com");
  });

  it("builds a password without a username", () => {
    const url = new UrlBuilder()
      .protocol("https")
      .domain("example.com")
      .password("pass")
      .build();
    expect(url).toBe("https://:pass@example.com/");
  });

  it("keeps the deprecated slash helper callable", () => {
    expect(new UrlBuilder().removeLeadingTrailingSlashes("//a/b//")).toBe(
      "a/b",
    );
  });

  it("should build a URL with port", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .port(8080)
      .build();
    expect(url).toBe("https://example.com:8080/");
  });

  it("should return the correct href", () => {
    const builder = new UrlBuilder();
    builder.protocol("https").domain("example.com").path("/test");
    expect(builder.href).toBe("https://example.com/test");
  });

  it.each(["/test", "test/", "/test/"])(
    "removes leading and trailing slashes from the path",
    (path) => {
      const builder = new UrlBuilder();
      const url = builder
        .protocol("https")
        .domain("example.com")
        .path(path)
        .build();
      expect(url).toBe("https://example.com/test");
    },
  );

  const domainlessCaseFactories = [
    { description: "a new builder", factory: () => new UrlBuilder() },
    {
      description: "a builder with protocol",
      factory: () => new UrlBuilder().protocol("https"),
    },
    {
      description: "a builder with path",
      factory: () => new UrlBuilder().path("/test"),
    },
    {
      description: "a builder with param",
      factory: () => new UrlBuilder().param("key", "value"),
    },
    {
      description: "a builder with hash",
      factory: () => new UrlBuilder().hash("section"),
    },
  ];

  describe.each(domainlessCaseFactories)(
    "given $description without a domain",
    ({ factory }) => {
      const expectedError = "Domain is required to build the URL.";

      it("throws an error when calling `build`", () => {
        expect(() => factory().build()).toThrow(expectedError);
      });

      it("throws an error when calling `toURL`", () => {
        expect(() => factory().toURL()).toThrow(expectedError);
      });

      it("throws an error when calling `href`", () => {
        expect(() => factory().href).toThrow(expectedError);
      });
    },
  );

  it("should return a URL object", () => {
    const builder = new UrlBuilder();
    const url = builder
      .protocol("https")
      .domain("example.com")
      .path("/test")
      .toURL();
    expect(url).toBeInstanceOf(URL);
    expect(url.href).toBe("https://example.com/test");
  });

  /**
   * note that the URL constructor will add a trailing slash
   * to the url for certain protocols
   */
  const protocolCases = [
    [`ssh`, "ssh://site.com"],
    [`data`, "data://site.com"],
    [`mailto`, "mailto://site.com"],
    [`tel`, "tel://site.com"],
    [`http`, "http://site.com/"],
    [`https`, "https://site.com/"],
    [`ftp`, "ftp://site.com/"],
    [`ws`, "ws://site.com/"],
    [`wss`, "wss://site.com/"],
    [`file`, "file://site.com/"],
    [`custom`, "custom://site.com"],
  ] as const;

  it.each(protocolCases)("`%s` -> `%s`", (input, expected) => {
    let url = new UrlBuilder().protocol(input).domain("site.com").build();
    expect(url).toBe(expected);
  });
});

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length === 0) yield [];
  for (const [index, item] of items.entries()) {
    const rest = items.filter((_, i) => i !== index);
    for (const order of permutations(rest)) yield [item, ...order];
  }
}
