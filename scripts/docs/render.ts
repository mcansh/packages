import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { dirname, join } from "node:path"

import * as shiki from "@gerrit0/mini-shiki"
import MarkdownIt from "markdown-it"

import config from "../../typedoc.json" with { type: "json" }
import { layout } from "./layout.ts"
import type { Page } from "./routes.ts"

const pages: Page[] = JSON.parse(readFileSync("build/docs/pages.json", "utf8"))
const urls = new Map(pages.map((page) => [page.file, page.url]))
const reference = "build/docs/reference"
const output = "public/dev"
const themes = {
  light: "github-light-default",
  dark: "github-dark-default",
} as const
await shiki.loadBuiltinWasm()
const highlighter = await shiki.createShikiInternal({
  engine: await shiki.createOnigurumaEngine(),
  themes: [shiki.bundledThemes[themes.light], shiki.bundledThemes[themes.dark]],
  langs: [
    shiki.bundledLanguages.typescript,
    shiki.bundledLanguages.tsx,
    shiki.bundledLanguages.javascript,
    shiki.bundledLanguages.json,
    shiki.bundledLanguages.shellscript,
  ],
})
const markdown = new MarkdownIt({
  linkify: true,
  highlight(code, lang): string {
    if (!highlighter.getLoadedLanguages().includes(lang)) return ""
    let lines = shiki.codeToTokensWithThemes(highlighter, code, {
      lang,
      themes,
    })
    return lines
      .map((line) =>
        line
          .map(({ content, variants }) => {
            let text = markdown.utils.escapeHtml(content)
            let { light, dark } = variants
            return `<span style="color:light-dark(${light.color},${dark.color})">${text}</span>`
          })
          .join(""),
      )
      .join("\n")
  },
})

markdown.core.ruler.after("inline", "resolve-api-links", (state) => {
  for (let block of state.tokens) {
    for (let token of block.children ?? []) {
      if (token.type !== "link_open" && token.type !== "image") continue
      let attr = token.type === "image" ? "src" : "href"
      let href = token.attrGet(attr)
      if (!href || /^(?:[a-z]+:|\/|#)/i.test(href)) continue
      let target = new URL(href, new URL(state.env.file, config.hostedBaseUrl))
      let path = decodeURIComponent(target.pathname.slice(1))
      let url = urls.get(path)
      if (
        !url &&
        !(path.startsWith("_media/") && existsSync(join(reference, path)))
      )
        throw new Error(`Broken link in ${state.env.file}: ${href}`)
      token.attrSet(
        attr,
        (url ?? target.pathname) + target.search + target.hash,
      )
    }
  }
})

rmSync(output, { recursive: true, force: true })
mkdirSync(output, { recursive: true })
copyFileSync("build/docs/api.json", join(output, "api.json"))
copyFileSync("scripts/docs/style.css", join(output, "style.css"))
if (existsSync(join(reference, "_media")))
  cpSync(join(reference, "_media"), join(output, "_media"), { recursive: true })
for (let page of pages) {
  let source = readFileSync(join(reference, page.file), "utf8")
  let html = markdown.render(source, page)
  let file = join(output, page.url, "index.html")
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, layout(page, pages, html))
}
highlighter.dispose()
const redirects = ["/ /api/ 302", "/index.html /api/ 301"]
for (let { legacyUrl, url } of pages) {
  redirects.push(`${legacyUrl} ${url} 301`, `${legacyUrl}.html ${url} 301`)
}
writeFileSync(join(output, "_redirects"), redirects.join("\n") + "\n")
const entries = pages.map(
  (page) => `<url><loc>${new URL(page.url, config.hostedBaseUrl)}</loc></url>`,
)
writeFileSync(
  join(output, "sitemap.xml"),
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`,
)
