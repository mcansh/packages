# Published package runtime checks

These tests install npm tarballs into isolated consumer projects and exercise the public entry points on each package's minimum declared Node.js version. They cover ESM and CommonJS loading, React rendering, file disposal, URL construction, response matchers, Vitest registration, and interface/readonly JSON payload declarations.

Prepare the fixtures using the repository's build runtime:

```sh
pnpm run build:packages
pnpm run test:engines:prepare
```

The preparation command prints each generated runtime directory and writes a local `vitest.config.mjs` so the registration command does not load the workspace Vitest config. Switch to that exact Node.js version, enter its directory under `.package-engines`, and run:

```sh
npm install --ignore-scripts --engine-strict --no-audit --no-fund
node --test runtime.test.mjs
node node_modules/vitest/vitest.mjs run registration.test.mjs
node node_modules/typescript/bin/tsc --project tsconfig.json
```

CI runs these commands on Linux, macOS, and Windows after downloading the packed fixtures from the build job. Packages whose engines exclude a runtime are omitted from that consumer, and `runtime.test.mjs` skips the entry-point checks for those omitted packages. The consumer installs Vitest 3.2.4 whenever the workspace Vitest version is outside the packed matchers peer range, and also on early Node 20, where Vitest 5 cannot run.

The preparation command also creates `vitest/<version>` consumers for the supported matcher peer majors. On Node 24, enter one of these directories, install with `npm install --ignore-scripts --engine-strict --strict-peer-deps --no-audit --no-fund`, run the registration test, and run `tsc --project tsconfig.json` using the installed TypeScript. These consumers check the packed declarations with `skipLibCheck: false`.
