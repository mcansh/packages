# Packages

Collection of packages created by [@mcansh](https://github.com/mcansh)

All packages are packaged underneath the @mcansh scope

- [create-temporary-files](./packages/create-temporary-files)
- [http-helmet](./packages/http-helmet)
- [url](./packages/url)
- [vitest-response-matchers](./packages/vitest-response-matchers)

## API documentation

Run `pnpm run docs:preview` to build the site and preview it with Wrangler.
Open `/api/` for the package index. Export pages use paths like
`/api/url/class/UrlBuilder/`. The site redirects old TypeDoc URLs.

Edit the package README for the package overview. Add a fenced TypeScript or
TSX snippet to the export's JSDoc `@example` tag for its usage section.

1. `pnpm run docs:generate` reads the package entry points with TypeDoc and writes
   `build/docs/api.json`. The Markdown plugin and `scripts/docs/generate.ts` turn
   that model into reference pages under `build/docs/reference/`.
2. `pnpm run docs:build` runs generation and renders the Markdown with the layout
   and styles in `scripts/docs/`. Wrangler runs this command before serving or
   deploying `public/dev/`.
3. `pnpm run docs:test` rebuilds the site and checks links and API content.

Git ignores both output directories.

## Release workflow checks

Run `node --test scripts/release-workflow.spec.mjs` to check release branches,
publication conditions and the Changesets inputs. The test reads `action.yml`
from GitHub at the commit pinned in the workflow. It never runs the action.
