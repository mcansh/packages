# Packages

Collection of packages created by [@mcansh](https://github.com/mcansh)

All packages are packaged underneath the @mcansh scope

- [create-temporary-files](./packages/create-temporary-files)
- [http-helmet](./packages/http-helmet)
- [url](./packages/url)
- [vitest-response-matchers](./packages/vitest-response-matchers)

## API documentation

Run `pnpm run docs:preview` to build the site and preview it with Wrangler.
Edit the package README or the JSDoc in the package source to change the content.

1. `pnpm run docs:generate` reads the package entry points with TypeDoc and writes
   `build/docs/api.json`. The Markdown plugin and `scripts/docs/generate.js` turn
   that model into reference pages under `build/docs/reference/`.
2. `pnpm run docs:build` runs generation and renders the Markdown with the layout
   and styles in `scripts/docs/`. Wrangler runs this command before serving or
   deploying `public/dev/`.
3. `pnpm run docs:test` rebuilds the site and checks links and API content.

Git ignores both output directories.
