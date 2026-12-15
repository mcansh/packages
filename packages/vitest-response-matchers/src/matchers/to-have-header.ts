import type { MatcherResult } from "./matcher";

export function toHaveHeader(
  response: Response | ResponseInit,
  header: string,
  expected?: string,
): MatcherResult {
  let headers =
    response.headers instanceof Headers
      ? response.headers
      : new Headers(response.headers);

  if (expected == undefined) {
    let pass = headers.has(header);
    return {
      pass,
      message: () => {
        return pass
          ? `Expected response header "${header}" to be absent, but it was found`
          : `Expected response header "${header}" to be present, but it was not found`;
      },
      actual: headers.get(header),
      expected: undefined,
    };
  }

  let actual = headers.get(header);

  return {
    message: () =>
      `Expected response header "${header}" to be "${expected}", but got "${actual}"`,
    pass: actual === expected,
    actual,
    expected,
  };
}

if (import.meta.vitest) {
  let { expect, it } = import.meta.vitest;

  expect.extend({ toHaveHeader });

  it("toHaveHeader matcher", () => {
    let response = new Response("Hello, world!", {
      headers: { "x-custom-header": "custom-value" },
    });
    expect(response).toHaveHeader("x-custom-header", "custom-value");
  });

  it("ResponseInit", () => {
    expect({ headers: { "x-custom-header": "custom-value" } }).toHaveHeader(
      "x-custom-header",
      "custom-value",
    );
  });

  it.fails("toHaveHeader matcher - negative case", () => {
    let response = new Response("Hello, world!", {
      headers: { "x-custom-header": "custom-value" },
    });
    expect(response).toHaveHeader("x-custom-header", "wrong-value");
  });

  it("only checks for presence of header", () => {
    let response = new Response("Hello, world!", {
      headers: { "x-custom-header": "custom-value" },
    });
    expect(response).toHaveHeader("x-custom-header");
  });

  it.fails("fails when header is not present", () => {
    let response = new Response("Hello, world!");
    expect(response).toHaveHeader("x-cache-hit");
  });

  it("says a missing header was not found when no value is expected", () => {
    let response = new Response("Hello, world!");
    expect(() => expect(response).toHaveHeader("x-cache-hit")).toThrow(
      'Expected response header "x-cache-hit" to be present, but it was not found',
    );
  });

  it("says a present header was found when asserting it is absent", () => {
    let response = new Response("Hello, world!", {
      headers: { "x-custom-header": "custom-value" },
    });
    expect(() => expect(response).not.toHaveHeader("x-custom-header")).toThrow(
      'Expected response header "x-custom-header" to be absent, but it was found',
    );
  });
}
