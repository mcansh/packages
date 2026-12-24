# @mcansh/url

## 0.3.2

### Patch Changes

- bebbc99: Drop the stale packageManager pin and the unused imports map.
- e18c421: Verify published package entry points on their minimum Node.js runtimes.

  Refresh url's build tooling while preserving URL validation and builder behavior.

## 0.3.1

### Patch Changes

- b872921: add screenshot to readme

## 0.3.0

### Minor Changes

- 7e1a5fb: add UrlBuilder

  ```ts
  const builder = new UrlBuilder()
  builder.protocol("https").domain("example.com").path("/test").build()

  // => https://example.com/test
  ```

### Patch Changes

- c79afa8: bump dependencies to latest versions
- 3826f9d: add license to both packages during build
