import { writeFileSync } from "node:fs"
import { relative, dirname } from "node:path/posix"

import { Application, ReflectionKind } from "typedoc"
import { MarkdownPageEvent } from "typedoc-plugin-markdown"

const app = await Application.bootstrapWithPlugins(
  {
    plugin: ["typedoc-plugin-markdown"],
    entryPoints: ["build/docs/api.json"],
    entryPointStrategy: "merge",
    markdown: "build/docs/reference",
    hideBreadcrumbs: true,
    hidePageHeader: true,
    useCodeBlocks: true,
    readme: "none",
  },
  [],
)
const project = await app.convert()
if (!project) throw new Error("Could not load TypeDoc model")

const pages = []
app.renderer.on(MarkdownPageEvent.END, (event) => {
  let { model, url: file } = event
  if (model === project) {
    pages.push({
      file,
      title: project.name,
      kind: "Home",
      packageName: "",
      url: "/index.html",
    })
    event.contents = event.contents.replace(
      "## Modules",
      "API documentation for [@mcansh](https://github.com/mcansh) packages.",
    )
    return
  }

  let pkg = model
  while (pkg.parent !== project) pkg = pkg.parent
  let kind = ReflectionKind[model.kind]
  let directory =
    kind === "TypeAlias"
      ? "types"
      : kind === "Class"
        ? "classes"
        : kind.toLowerCase() + "s"
  let slug = model.getFullName().replaceAll(/[^\w.-]/g, "_")
  let url = `/${directory}/${slug}.html`
  if (pages.some((page) => page.url === url))
    throw new Error(`Duplicate page: ${url}`)
  if (model === pkg) kind = "Package"
  if (kind === "Module" && !model.children?.length) {
    let overview = pages.find(
      (page) => page.kind === "Package" && page.packageName === pkg.name,
    )
    let link = relative(dirname(file), overview.file)
    event.contents += `\nThis entry point has no named exports. See [${pkg.name}](${link}) for setup instructions.\n`
  }
  if (kind !== "Package" && kind !== "Module") {
    event.contents = event.contents.replace(/^# [^:]+: /, "# ")
  }
  pages.push({ file, title: model.name, packageName: pkg.name, kind, url })
})
await app.generateOutputs(project)
if (app.logger.hasErrors()) throw new Error("Markdown generation failed")
writeFileSync("build/docs/pages.json", JSON.stringify(pages, null, 2))
