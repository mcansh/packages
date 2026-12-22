import { describe, expect, it } from "vitest";
import { url, urlString } from "./url.js";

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
  [`https://site.com?hello`, "https://site.com/"],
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

it("omits empty values by default and keeps zero and false", () => {
  expect(urlString`https://site.com/?q=&flag&x=${""}`).toBe(
    "https://site.com/",
  );
  expect(url`https://site.com/?flag&n=${0}`.search).toBe("?n=0");
  expect(urlString`https://site.com/?n=${0}`).toBe("https://site.com/?n=0");
  expect(urlString`https://site.com/?flag=${false}`).toBe(
    "https://site.com/?flag=false",
  );
});

const keepEmpty = urlString({ omitEmptyValues: false });

it("keeps empty values when configured", () => {
  expect(keepEmpty`https://site.com/?q=${""}`).toBe("https://site.com/?q=");
  expect(keepEmpty`https://site.com/?q=${""}&user=${"ada"}`).toBe(
    "https://site.com/?q=&user=ada",
  );
  expect(keepEmpty`https://site.com/?q=${""}&user=${null}`).toBe(
    "https://site.com/?q=",
  );
});

it("drops a nullish query key that is not valid percent-encoding", () => {
  expect(keepEmpty`https://site.com/?100%=${null}`).toBe("https://site.com/");
});

it("drops a nullish value when the query key is interpolated", () => {
  let key = "foo";
  expect(keepEmpty`https://site.com/?${key}=${null}`).toBe("https://site.com/");
  expect(keepEmpty`https://site.com/?${key}=${null}&q=${"x"}`).toBe(
    "https://site.com/?q=x",
  );
  expect(keepEmpty`https://site.com/?${key}=${""}`).toBe(
    "https://site.com/?foo=",
  );
});

it("drops a nullish valueless query flag", () => {
  expect(keepEmpty`https://site.com/?flag${undefined}`).toBe(
    "https://site.com/",
  );
  expect(keepEmpty`https://site.com/?flag${undefined}&q=${"x"}`).toBe(
    "https://site.com/?q=x",
  );
  expect(keepEmpty`https://site.com/?flag${""}`).toBe(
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
        keepEmpty`https://site.com/?${key}=&${key}=x&${key}=${missing}`,
      ).toBe(`https://site.com/?${expected}`);
      expect(keepEmpty`https://site.com/?${key}=${missing}&n=0`).toBe(
        "https://site.com/?n=0",
      );
    }
  },
);

it("keeps the last retained value even when a key has multiple empty entries", () => {
  expect(keepEmpty`https://site.com/?q=x&q=${""}&q=${null}`).toBe(
    "https://site.com/?q=",
  );
  expect(keepEmpty`https://site.com/?q=${null}&q=x&q=${undefined}`).toBe(
    "https://site.com/?q=x",
  );
});

it("keeps query entries independent of fragments and paths", () => {
  expect(keepEmpty`https://site.com/?q=&x=1#?q=${null}`).toBe(
    "https://site.com/?q=&x=1#?q=",
  );
  expect(keepEmpty`https://site.com/a&q=${undefined}?q=`).toBe(
    "https://site.com/a&q=?q=",
  );
});

it("keeps a trailing space when the following nullish param is removed", () => {
  const q = "New York ";
  expect(keepEmpty`https://site.com/?q=${q}&page=${null}`).toBe(
    "https://site.com/?q=New+York+",
  );
});

it.each(["x\t", "x\n", "x\r"])(
  "still strips %j when the following nullish param is removed",
  (q) => {
    expect(keepEmpty`https://site.com/?q=${q}&page=${null}`).toBe(
      "https://site.com/?q=x",
    );
  },
);

it("keeps partial values around nullish interpolations", () => {
  expect(
    keepEmpty`https://site.com/?a=x${null}&b=${undefined}y&c==${null}`,
  ).toBe("https://site.com/?a=x&b=y&c=%3D");
});

it.each([true, false])(
  "applies omitEmptyValues=%s to both template tags",
  (omitEmptyValues) => {
    const options = { omitEmptyValues };
    const expected = omitEmptyValues
      ? "?n=0&ok=false"
      : "?flag=&q=&n=0&ok=false";
    const object = url(
      options,
    )`https://site.com/?flag&q=${""}&n=${0}&ok=${false}&x=${null}&y=undefined`;
    expect(object).toBeInstanceOf(URL);
    expect(object.search).toBe(expected);
    expect(
      urlString(
        options,
      )`https://site.com/?flag&q=${""}&n=${0}&ok=${false}&x=${undefined}&y=null`,
    ).toBe("https://site.com/" + expected);
  },
);

it("keeps the previous value when an empty duplicate is omitted", () => {
  expect(urlString({})`https://site.com/?q=x&q=${""}`).toBe(
    "https://site.com/?q=x",
  );
  expect(keepEmpty`https://site.com/?q=x&q=${""}`).toBe("https://site.com/?q=");
});
