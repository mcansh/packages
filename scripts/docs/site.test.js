import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"

import pages from "../../build/docs/pages.json" with { type: "json" }

test("package and export pages link to published assets", () => {
  for (let { url } of pages) {
    let html = readFileSync(join("public/dev", url), "utf8")
    assert.match(html, /<h1>.+<\/h1>/, url)
    for (let [, path] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      assert.ok(
        existsSync(join("public/dev", decodeURIComponent(path))),
        `${url} links to ${path}`,
      )
    }
  }
})

test("the reference preserves nested exports, signatures and links to parameter types", () => {
  let html = readFileSync(
    "public/dev/functions/_mcansh_http-helmet.index.createSecureHeaders.html",
    "utf8",
  )
  let main = html.split('<main id="content">')[1]
  assert.match(main, /function createSecureHeaders\(/)
  assert.ok(
    main.includes(
      'href="/types/_mcansh_http-helmet.index.CreateSecureHeaders.html"',
    ),
  )
})
