import type { Page } from "./routes.ts"

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

export function layout(page: Page, pages: Page[], html: string) {
  let packages = Map.groupBy(pages, (item) => item.packageName)
  let navigation = []
  for (let [name, items] of packages) {
    if (!name) continue
    let links = items.map((item) => {
      let current = item.url === page.url ? ' aria-current="page"' : ""
      let label = item.kind === "Package" ? name : item.title
      return `<a href="${escapeHtml(item.url)}"${current}>${escapeHtml(label)}</a>`
    })
    navigation.push(`<section>${links.join("")}</section>`)
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(page.title)} · @mcansh packages</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <a class="skip" href="#content">Skip to content</a>
  <header>
    <a href="/api/"><strong>@mcansh</strong> / packages</a>
    <a href="https://github.com/mcansh/packages">GitHub ↗</a>
  </header>
  <div class="layout">
    <details open>
      <summary>Browse API</summary>
      <input hidden type="search" aria-label="Filter packages and exports" placeholder="Filter packages and exports">
      <nav aria-label="API reference">
        ${navigation.join("")}
        <p role="status" hidden>No matching packages or exports.</p>
      </nav>
    </details>
    <main id="content">
      <div class="kind">${page.packageName && page.kind !== "Package" ? escapeHtml(page.packageName) + " / " : ""}${page.kind === "Home" ? "API reference" : escapeHtml(page.kind)}</div>
      ${html}
    </main>
  </div>
  <script>
    let menu = document.querySelector(".layout > details")
    let narrow = matchMedia("(max-width: 48rem)")
    menu.open = !narrow.matches
    narrow.onchange = () => { menu.open = !narrow.matches }
    let search = menu.querySelector("input")
    search.hidden = false
    search.oninput = () => {
      let query = search.value.trim().toLowerCase()
      for (let group of menu.querySelectorAll("section")) {
        let [pkg, ...exports] = group.children
        let match = pkg.textContent.toLowerCase().includes(query)
        for (let link of exports) {
          link.hidden = !match && !link.textContent.toLowerCase().includes(query)
        }
        group.hidden = !match && exports.every(link => link.hidden)
      }
      menu.querySelector("[role=status]").hidden = !!menu.querySelector("section:not([hidden])")
    }
  </script>
</body>
</html>`
}
