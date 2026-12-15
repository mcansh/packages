import { describe, expect, it } from "vitest";
import { urlString } from "./url.js";

describe("invalid", () => {
  it("not passed a url", () => {
    expect(() => urlString`hello world`).toThrow(
      new TypeError('Invalid URL: "hello world"'),
    );
  });

  it("empty string", () => {
    expect(() => urlString``).toThrow(new TypeError('Invalid URL: ""'));
  });

  it("called as function", () => {
    expect(() => urlString("")).toThrow(
      new TypeError(`function must be used as template string`),
    );
  });
});

/**
 * note that the URL constructor will add a trailing slash
 * to the url for certain protocols
 */
const cases = [
  [`ssh://site.com`, "ssh://site.com"],
  [`data://site.com`, "data://site.com"],
  [`mailto://site.com`, "mailto://site.com"],
  [`tel://site.com`, "tel://site.com"],
  [`http://site.com`, "http://site.com/"],
  [`https://site.com`, "https://site.com/"],
  [`https://site.com?hello`, "https://site.com/?hello="],
  [`ftp://site.com`, "ftp://site.com/"],
  [`ws://site.com`, "ws://site.com/"],
  [`wss://site.com`, "wss://site.com/"],
  [`file://site.com`, "file://site.com/"],
] as const;

describe("basic urls", () => {
  it.each(cases)("`%s` -> `%s`", (input, expected) => {
    expect(urlString`${input}`).toBe(expected);
  });
});

it("non-interpolated url", () => {
  expect(urlString`https://site.com/path`).toBe("https://site.com/path");
});

it("interpolated url with values", () => {
  let q = "my search";
  let actual = urlString`https://site.com/path?q=${q}`;
  expect(actual).toBe("https://site.com/path?q=my+search");
});

it("interpolated url with only undefined/null values", () => {
  let filter = undefined;
  let user = null;
  let q = undefined;
  let actual = urlString`https://site.com/path?q=${q}&user=${user}&filter=${filter}`;
  expect(actual).toBe("https://site.com/path");
});

it("interpolated url with valid, and undefined/null values", () => {
  let filter = undefined;
  let user = null;
  let q = "my search";
  let actual = urlString`https://site.com/path?q=${q}&user=${user}&filter=${filter}`;
  expect(actual).toBe("https://site.com/path?q=my+search");
});

it("keeps falsy query values other than null and undefined", () => {
  expect(urlString`https://site.com/?n=${0}`).toBe("https://site.com/?n=0");
  expect(urlString`https://site.com/?flag=${false}`).toBe(
    "https://site.com/?flag=false",
  );
  expect(urlString`https://site.com/?q=${""}`).toBe("https://site.com/?q=");
  expect(urlString`https://site.com/?q=${""}&user=${"ada"}`).toBe(
    "https://site.com/?q=&user=ada",
  );
  expect(urlString`https://site.com/?q=${""}&user=${null}`).toBe(
    "https://site.com/?q=",
  );
});

it("drops a nullish query key that is not valid percent-encoding", () => {
  expect(urlString`https://site.com/?100%=${null}`).toBe("https://site.com/");
});

it("drops a nullish value when the query key is interpolated", () => {
  let key = "foo";
  expect(urlString`https://site.com/?${key}=${null}`).toBe("https://site.com/");
  expect(urlString`https://site.com/?${key}=${null}&q=${"x"}`).toBe(
    "https://site.com/?q=x",
  );
  expect(urlString`https://site.com/?${key}=${""}`).toBe(
    "https://site.com/?foo=",
  );
});

it("drops a nullish valueless query flag", () => {
  expect(urlString`https://site.com/?flag${undefined}`).toBe(
    "https://site.com/",
  );
  expect(urlString`https://site.com/?flag${undefined}&q=${"x"}`).toBe(
    "https://site.com/?q=x",
  );
  expect(urlString`https://site.com/?flag${""}`).toBe(
    "https://site.com/?flag=",
  );
});

it("drops a nullish query param that comes before a kept value", () => {
  let user = null;
  expect(urlString`https://site.com/?n=${0}&user=${user}`).toBe(
    "https://site.com/?n=0",
  );
});

it("static url with valid, and undefined/null values", () => {
  let actual = urlString`https://site.com/path?q=my+search&user=null&filter=undefined`;
  expect(actual).toBe("https://site.com/path?q=my+search");
});

it.each([
  {
    filter: undefined,
    user: null,
    q: "my search",
    expected: "https://user:pass@site.com:8080/path?q=my+search#hash",
  },
  {
    filter: undefined,
    user: "1",
    q: null,
    expected: "https://user:pass@site.com:8080/path?user=1#hash",
  },
])("url with auth, port, query, hash", ({ expected, filter, q, user }) => {
  let actual = urlString`https://user:pass@site.com:8080/path?q=${q}&user=${user}&filter=${filter}#hash`;
  expect(actual).toBe(expected);
});

it.each(["first+name", "first%20name", "a?b", "a%20b%", "a%26b", "a%3Db", ""])(
  "omits only the nullish occurrence of key %s",
  (key) => {
    for (const missing of [null, undefined]) {
      const expected = new URLSearchParams(`${key}=x`).toString();
      expect(
        urlString`https://site.com/?${key}=&${key}=x&${key}=${missing}`,
      ).toBe(`https://site.com/?${expected}`);
      expect(urlString`https://site.com/?${key}=${missing}&n=0`).toBe(
        "https://site.com/?n=0",
      );
    }
  },
);

it("keeps the last retained value even when a key has multiple empty entries", () => {
  expect(urlString`https://site.com/?q=x&q=${""}&q=${null}`).toBe(
    "https://site.com/?q=",
  );
  expect(urlString`https://site.com/?q=${null}&q=x&q=${undefined}`).toBe(
    "https://site.com/?q=x",
  );
});

it("keeps query entries independent of fragments and paths", () => {
  expect(urlString`https://site.com/?q=&x=1#?q=${null}`).toBe(
    "https://site.com/?q=&x=1#?q=",
  );
  expect(urlString`https://site.com/a&q=${undefined}?q=`).toBe(
    "https://site.com/a&q=?q=",
  );
});

it("keeps partial values around nullish interpolations", () => {
  expect(
    urlString`https://site.com/?a=x${null}&b=${undefined}y&c==${null}`,
  ).toBe("https://site.com/?a=x&b=y&c=%3D");
});
