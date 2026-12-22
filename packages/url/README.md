# @mcansh/url

Build URLs with a tagged template or a chainable builder. Based on this tweet: [![tweet](./static/tweet.jpg)](https://x.com/Steve8708/status/1792939860820644201)

## Example

### Functional

`url` returns a `URL` and `urlString` returns its string representation.
Both omit query entries whose value is `null`, `undefined`, `"null"`, or `"undefined"`.
They keep `0` and `false`. By default, they omit empty strings and bare flags such as `?hello`.
When a key repeats, the last retained value wins.

```ts
import { urlString } from "@mcansh/url";

let filter = undefined;
let user = null;
let q = "my search";
urlString`https://site.com/path?q=${q}&user=${user}&filter=${filter}`;
// => "https://site.com/path?q=my+search"
```

### Builder Pattern

Pass unencoded credentials to `.username()` and `.password()`. The builder encodes
each component and accepts the domain, credentials, and port in any order.

```ts
import { UrlBuilder } from "@mcansh/url";

new UrlBuilder()
  .protocol("https")
  .domain("site.com")
  .path("/path")
  .param("q", "my search")
  .param("userId", 5)
  .param("filter", "category")
  .build();
// => "https://site.com/path?q=my%20search&userId=5&filter=category"
```

### Empty query values

`omitEmptyValues` defaults to `true` for all three APIs. Set it to `false` to keep
empty strings and bare flags. Both `?flag` and `?flag=` serialize as `?flag=`.

```ts
import { url, urlString, UrlBuilder } from "@mcansh/url";

const options = { omitEmptyValues: false };
const keepEmpty = urlString(options);

urlString`https://site.com/?flag&q=${""}&n=${0}`;
// => "https://site.com/?n=0"

keepEmpty`https://site.com/?flag&q=${""}&n=${0}`;
// => "https://site.com/?flag=&q=&n=0"

url(options)`https://site.com/?flag&q=${null}`.search;
// => "?flag="

new UrlBuilder(options).domain("site.com").param("q", "").build();
// => "http://site.com/?q="
```

If you relied on `UrlBuilder` keeping empty strings in 0.3.0, pass
`{ omitEmptyValues: false }` when constructing the builder.
