# Contributing

Pull requests target `dev`. That is the default branch.

Commit subjects use Conventional Commits with a lowercase description, as in
`docs: add a security policy`.

## Setup

Use Node.js 22.19 or newer and pnpm 12.30.1. `package.json` pins that pnpm
version.

```sh
pnpm install
```

## Checks

The build job builds the packages, typechecks, and tests the docs site. The
test job runs Vitest with coverage.

```sh
pnpm run build
pnpm run typecheck
pnpm run docs:test
pnpm run test:ci
```

`pnpm test` runs Vitest without coverage.

`pnpm run format` runs the formatter. The autofix workflow rewrites a pull
request that does not match it. CI does not run `pnpm run lint`.

## Changesets

Add a changeset when a published package should get a new version:

```sh
pnpm changeset
```

The command asks which packages changed and which semver bump to use. Write
the summary for package users. The release workflow copies that summary into
`CHANGELOG.md` when it versions the packages. Leave the changelog files
alone.

Documentation, CI, and other changes that do not ship in a package do not
need a changeset.
