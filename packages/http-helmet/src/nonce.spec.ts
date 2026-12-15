import { expect, it, vi } from "vitest";

import { createNonce } from "./index.ts";

it("generates distinct base64-encoded 128-bit nonces", () => {
  let first = createNonce();
  let second = createNonce();
  expect(first).not.toBe(second);
  expect(atob(first)).toHaveLength(16);
  expect(atob(second)).toHaveLength(16);
});

it.each([true, false])(
  "encodes a nonce with toBase64 available: %s",
  (available) => {
    const bytes = Uint8Array.from({ length: 16 }, (_, i) => i * 17);
    let original = Object.getOwnPropertyDescriptor(
      Uint8Array.prototype,
      "toBase64",
    );
    let toBase64 = vi.fn(function (this: Uint8Array) {
      return btoa(String.fromCharCode(...this));
    });
    Object.defineProperty(Uint8Array.prototype, "toBase64", {
      configurable: true,
      value: available ? toBase64 : undefined,
    });
    const random = vi.spyOn(crypto, "getRandomValues").mockReturnValue(bytes);

    try {
      expect(createNonce()).toBe("ABEiM0RVZneImaq7zN3u/w==");
      expect(toBase64).toHaveBeenCalledTimes(available ? 1 : 0);
    } finally {
      random.mockRestore();
      if (original) {
        Object.defineProperty(Uint8Array.prototype, "toBase64", original);
      } else {
        Reflect.deleteProperty(Uint8Array.prototype, "toBase64");
      }
    }
  },
);
