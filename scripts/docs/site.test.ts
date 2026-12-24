import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"

import pages from "../../build/docs/pages.json" with { type: "json" }

function readPage(url: string) {
  return readFileSync(join("public/dev", url, "index.html"), "utf8")
}

function textContent(html: string) {
  let text = ""
  let inTag = false
  for (let char of html) {
    if (!inTag && char === "<") inTag = true
    else if (inTag && char === ">") inTag = false
    else if (!inTag) text += char
  }
  return text
}

test("the API index links to packages and their exports", () => {
  assert.ok(readPage("/api/").includes('href="/api/url/"'))
  assert.ok(readPage("/api/url/").includes('href="/api/url/class/UrlBuilder/"'))
  let html = readPage("/api/http-helmet/function/createSecureHeaders/")
  let main = html.split('<main id="content">')[1]
  assert.match(textContent(main), /function createSecureHeaders\(/)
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

test("code blocks include light and dark syntax colors and escape JSX", () => {
  let html = readPage("/api/http-helmet/function/NonceProvider/")
  let example = html.split('<code class="language-tsx">')[1].split("</code>")[0]
  let colors = new Set(example.match(/light-dark\(#[\da-f]+,#[\da-f]+\)/gi))
  assert.ok(colors.size > 1)
  assert.match(textContent(example), /&lt;NonceProvider nonce=/)
  assert.doesNotMatch(example, /<script/)
})
