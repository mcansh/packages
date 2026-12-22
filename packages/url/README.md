# @mcansh/url

a template string function to create urls. Null and undefined values are removed. Zero, false, and empty strings stay. Based on this tweet: [![tweet](./static/tweet.jpg)](https://x.com/Steve8708/status/1792939860820644201)

## Example

### Functional

```ts
let filter = undefined;
let user = null;
let count = 0;
let q = "my search";
urlString`https://site.com/path?q=${q}&user=${user}&filter=${filter}&count=${count}`;
// => "https://site.com/path?q=my+search&count=0"
```

### Builder Pattern

```ts
import { UrlBuilder } from "@mcansh/url";

new UrlBuilder()
  .domain("site.com")
  .path("/path")
  .param("q", "my search")
  .param<number>("userId", 5)
  .param<string>("filter", "category")
  .build();
// => "https://site.com/path?q=my+search&userId=5&filter=category"
```

Username, password, host, and port are stored separately, so call order does not change the authority. `build()` returns the same encoded string as `toURL().href`.
