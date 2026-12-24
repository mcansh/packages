import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"

import pages from "../../build/docs/pages.json" with { type: "json" }

function readPage(url: string) {
  return readFileSync(join("public/dev", url, "index.html"), "utf8")
}

test("the API index links to packages and their exports", () => {
  assert.ok(readPage("/api/").includes('href="/api/url/"'))
  assert.ok(readPage("/api/url/").includes('href="/api/url/class/UrlBuilder/"'))
  let html = readPage("/api/http-helmet/function/createSecureHeaders/")
  let main = html.split('<main id="content">')[1]
  assert.match(main, /function createSecureHeaders\(/)
  assert.ok(main.includes('href="/api/http-helmet/type/CreateSecureHeaders/"'))
})

test("every export has a usage example before the reference", () => {
  for (let { url, kind } of pages) {
    if (["Home", "Package", "Module"].includes(kind)) continue
    let html = readPage(url)
    assert.match(
      html,
      /<h2>Usage<\/h2>\s*<pre><code class="language-tsx?">[^]*?@mcansh\/[^]*?<h2>Reference<\/h2>/,
      url,
    )
    assert.doesNotMatch(html, /<h[23]>Example<\/h[23]>/, url)
  }
})

test("internal links resolve and old TypeDoc bookmarks redirect", () => {
  let redirects = new Set(
    readFileSync("public/dev/_redirects", "utf8").split("\n"),
  )
  for (let { url, legacyUrl } of pages) {
    assert.ok(redirects.has(`${legacyUrl}.html ${url} 301`))
    assert.ok(redirects.has(`${legacyUrl} ${url} 301`))
    for (let [, path] of readPage(url).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      let file = path.endsWith("/") ? path + "index.html" : path
      assert.ok(
        existsSync(join("public/dev", decodeURIComponent(file))),
        `${url} links to ${path}`,
      )
    }
  }
})
