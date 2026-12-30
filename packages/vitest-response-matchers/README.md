# @mcansh/vitest-response-matchers

Response assertion matchers for vitest

## Installation

Supports Vitest 3.2.4+, 4.x, and 5.x. Use a Node.js version supported by
your installed Vitest version (Vitest 5 requires Node.js 22.12+).

```shell
npm install @mcansh/vitest-response-matchers
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "types": ["@mcansh/vitest-response-matchers/client"]
  }
}
```

```typescript
// vitest.setup.ts
import "@mcansh/vitest-response-matchers"
```

## Usage

### `toHaveStatus`

Check if the response has a specific status code.

```typescript
let response = new Response("Hello World!")

expect(response).toHaveStatus(200)
```

### `toHaveHeader`

Check if the response has a specific header.

```typescript
let response = new Response("Hello World!", {
  headers: {
    "x-custom-header": "value",
  },
})

expect(response).toHaveHeader("x-custom-header", "value")
```

### `toHaveCookie`

Check one cookie. A string is the whole `Set-Cookie` value, with formatting normalized on both sides. An object compares only the fields you include. `name` is required, and omitting `value` checks that a cookie with that name is present.

```typescript
let response = new Response("Hello World!", {
  headers: {
    "Set-Cookie": "name=value; Path=/; HttpOnly",
  },
})

expect(response).toHaveCookie("name=value; Path=/; HttpOnly")
expect(response).toHaveCookie({
  name: "name",
  value: "value",
  path: "/",
  httpOnly: true,
})
expect(response).toHaveCookie({ name: "name" })
```

### `toHaveCookies`

Check if the response has any of the expected cookies. A string is a full cookie and formatting is normalized on both sides. An object compares only the fields you include, so omitting `value` matches by name. Pass `{ strict: true }` to require exactly those cookies, regardless of order.

```typescript
let response = new Response("Hello World!", {
  headers: {
    "Set-Cookie": "name=value; Path=/; HttpOnly",
  },
})

expect(response).toHaveCookies(["name=value; Path=/; HttpOnly"])
expect(response).toHaveCookies([
  { name: "name", value: "value", path: "/", httpOnly: true },
])
expect(response).toHaveCookies([{ name: "name" }])
```

### `toHaveStatusText`

Check if the response has a specific status text.

```typescript
let response = new Response("Hello World!", { statusText: "OK" })

expect(response).toHaveStatusText("OK")
```

### `toHaveStrictStatusText`

Check if the response has a specific status text according to the HTTP specification. (uses node:http)

```typescript
let response = new Response("Hello World!", {
  status: 400,
  statusText: "Bad Request",
})

expect(response).toHaveStrictStatusText()
```

### `toMatchResponse`

Check status and status text. Pass a `Response` to also compare the full header set and body. JSON bodies use deep equality. A plain object compares `headers` and `body` only when those fields are present: listed headers may be a subset, and `body` is the text body (`null` when the body is absent). This asynchronous matcher must be awaited.

```typescript
let response = new Response("Hello World!", { statusText: "OK" })

await expect(response).toMatchResponse(response)
await expect(response).toMatchResponse({ status: 200, statusText: "OK" })
```

### `toHaveBody`

Check if the response has a body. A `null` body fails; an empty string body still passes.

```typescript
let response = new Response("Hello World!")

expect(response).toHaveBody()
```

### `toHaveTextBody`

Check if the response has a specific text body. Use `null` for an absent body and `""` for an empty body. This asynchronous matcher must be awaited and does not consume the original response.

```typescript
let response = new Response("Hello World!")

await expect(response).toHaveTextBody("Hello World!")
```

### `toHaveJsonBody`

Check if the response has a specific JSON body using Vitest deep equality, including asymmetric matchers. Objects match regardless of key order; array order matters. JSON primitives, `null`, and values with `toJSON` are supported. This asynchronous matcher must be awaited and does not consume the original response.

```typescript
let response = new Response(JSON.stringify({ foo: "bar" }))

await expect(response).toHaveJsonBody({ foo: "bar" })
```

### `toThrowResponse`

Check if a function throws a `Response`. Async functions are awaited. A `Response` expectation also compares the body, including JSON deep equality. A `ResponseInit` compares status and status text only. This asynchronous matcher must be awaited.

```typescript
function throwResponse() {
  throw new Response("Hello World!")
}

await expect(() => throwResponse()).toThrowResponse(
  new Response("Hello World!"),
)
```
