import { ReflectionKind } from "typedoc"
import type { Reflection } from "typedoc"

export type Page = {
  file: string
  title: string
  kind: string
  packageName: string
  url: string
  legacyUrl: string
}

export function pageRoutes(model: Reflection, pkg: Reflection) {
  let name = pkg.name.replace(/^@mcansh\//, "")
  let kind = ReflectionKind[model.kind]
  let segment = kind === "TypeAlias" ? "type" : kind.toLowerCase()
  let url = `/api/${name}/`
  if (model !== pkg) url += `${segment}/${encodeURIComponent(model.name)}/`

  let directory = segment === "class" ? "classes" : segment + "s"
  let slug = model.getFullName().replaceAll(/[^\w.-]/g, "_")
  return { url, legacyUrl: `/${directory}/${slug}` }
}
