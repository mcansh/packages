import { writeFileSync } from "node:fs"
import { relative, dirname } from "node:path/posix"

import { Application, DeclarationReflection, ReflectionKind } from "typedoc"
import { MarkdownPageEvent } from "typedoc-plugin-markdown"

import { pageRoutes } from "./routes.ts"
import type { Page } from "./routes.ts"

const options = {
  plugin: [import.meta.resolve("typedoc-plugin-markdown")],
  entryPoints: ["build/docs/api.json"],
  entryPointStrategy: "merge" as const,
  markdown: "build/docs/reference",
  hideBreadcrumbs: true,
  hidePageHeader: true,
  useCodeBlocks: true,
  readme: "none",
}
const app = await Application.bootstrapWithPlugins(options, [])
const project = await app.convert()
if (!project) throw new Error("Could not load TypeDoc model")

const pages: Page[] = []
app.renderer.on(MarkdownPageEvent.END, (event) => {
  if (!(event instanceof MarkdownPageEvent) || !event.isReflectionEvent())
    return
  let { model, url: file } = event
  if (model === project) {
    pages.push({
      file,
      title: project.name,
      kind: "Home",
      packageName: "",
      url: "/api/",
      legacyUrl: "/modules",
    })
    event.contents = event.contents.replace(
      "# Packages\n\n## Modules",
      "# API reference\n\nBrowse the packages for usage examples, types, and source links.",
    )
    return
  }

  let pkg = model
  while (pkg.parent && pkg.parent !== project) pkg = pkg.parent
  let kind = ReflectionKind[model.kind]
  let { url, legacyUrl } = pageRoutes(model, pkg)
  if (pages.some((page) => page.url === url))
    throw new Error(`Duplicate page: ${url}`)
  if (model === pkg) kind = "Package"
  if (
    kind === "Module" &&
    model instanceof DeclarationReflection &&
    !model.children?.length
  ) {
    let overview = pages.find(
      (page) => page.kind === "Package" && page.packageName === pkg.name,
    )
    if (!overview) throw new Error(`Missing package overview for ${pkg.name}`)
    let link = relative(dirname(file), overview.file)
    event.contents += `\nThis entry point has no named exports. See [${pkg.name}](${link}) for setup instructions.\n`
  }
  if (kind !== "Package" && kind !== "Module") {
    let examples = new Set<string>()
    let content = event.contents
      .replace(/^# [^:]+: /, "# ")
      .replace(
        /^##+ Example\n\n(```tsx?\n[\s\S]*?^```)\n*/gm,
        (_, snippet: string) => {
          examples.add(snippet)
          return ""
        },
      )
    if (examples.size) {
      let usage = [...examples].join("\n\n")
      content = content.replace(
        /^# .+/,
        (title) => `${title}\n\n## Usage\n\n${usage}\n\n## Reference`,
      )
    }
    event.contents = content
  }
  pages.push({
    file,
    title: model.name,
    packageName: pkg.name,
    kind,
    url,
    legacyUrl,
  })
})
await app.generateOutputs(project)
if (app.logger.hasErrors()) throw new Error("Markdown generation failed")
writeFileSync("build/docs/pages.json", JSON.stringify(pages, null, 2))
