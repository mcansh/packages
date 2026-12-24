# @mcansh/url

a template string function to create urls and only keeping search params with values - based on this tweet: [![tweet](./static/tweet.jpg)](https://x.com/Steve8708/status/1792939860820644201)

## Example

### Functional

```ts
import { urlString } from "@mcansh/url"

let filter = undefined
let user = null
let q = "my search"
urlString`https://site.com/path?q=${q}&user=${user}&filter=${filter}`
// => "https://site.com/path?q=my+search"
```

### Builder Pattern

```ts
import { UrlBuilder } from "@mcansh/url"

new UrlBuilder()
  .domain("site.com")
  .path("/path")
  .param("q", "my search")
  .param("userId", 5)
  .param("filter", "category")
  .build()
// => "http://site.com/path?q=my%20search&userId=5&filter=category"
```
