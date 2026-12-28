import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  appendFileSync,
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

import semver from "semver"

const root = path.resolve(import.meta.dirname, "../..")
const output = path.resolve(process.argv[2] ?? ".package-engines")
const tarballs = path.join(output, "tarballs")
mkdirSync(tarballs, { recursive: true })

const packages = readdirSync(path.join(root, "packages"), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    let cwd = path.join(root, "packages", entry.name)
    let manifest = JSON.parse(
      readFileSync(path.join(cwd, "package.json"), "utf8"),
    )
    let engine = manifest.engines?.node
    assert.ok(
      engine,
      `${manifest.name} must declare its supported Node.js range`,
    )
    let minimum = semver.minVersion(engine)
    assert.ok(minimum, `${manifest.name} needs a valid Node.js engine range`)
    let packed = JSON.parse(
      execFileSync(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", tarballs],
        { cwd, encoding: "utf8" },
      ),
    )[0]
    return {
      name: manifest.name,
      engine,
      minimum: minimum.version,
      filename: packed.filename,
    }
  })

const versions = [...new Set(packages.map((pkg) => pkg.minimum))].sort(
  semver.compare,
)
const workspaceVitest = JSON.parse(
  readFileSync(path.join(root, "node_modules/vitest/package.json"), "utf8"),
)
const matchersVitest = JSON.parse(
  readFileSync(
    path.join(root, "packages/vitest-response-matchers/package.json"),
    "utf8",
  ),
).peerDependencies.vitest

for (let version of versions) {
  let directory = path.join(output, version)
  let packagesDirectory = path.join(directory, "packages")
  mkdirSync(packagesDirectory, { recursive: true })
  let dependencies = {}
  for (let pkg of packages) {
    if (!semver.satisfies(version, pkg.engine)) continue
    copyFileSync(
      path.join(tarballs, pkg.filename),
      path.join(packagesDirectory, pkg.filename),
    )
    dependencies[pkg.name] = `file:./packages/${pkg.filename}`
  }

  // Prefer the workspace Vitest when its engine and peer range permit it.
  let modernVitest =
    semver.satisfies(version, workspaceVitest.engines.node) &&
    semver.satisfies(workspaceVitest.version, matchersVitest)
  dependencies.vitest = modernVitest ? workspaceVitest.version : "3.2.4"
  // Pin Vitest 3's Vite peer to a release that supports early Node 20.
  if (!modernVitest) dependencies.vite = "6.4.3"
  // Exercise the minimum TypeScript version supported by http-helmet declarations.
  dependencies.typescript = "5.9.3"
  dependencies.react = "18.3.1"
  dependencies["react-dom"] = "18.3.1"
  writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify(
      {
        name: "package-engine-tests",
        private: true,
        type: "module",
        dependencies,
      },
      null,
      2,
    ) + "\n",
  )
  for (let fixture of [
    "runtime.test.mjs",
    "registration.test.mjs",
    "consumer-types.ts",
    "tsconfig.json",
    "vitest.config.mjs",
  ]) {
    copyFileSync(
      path.join(import.meta.dirname, fixture),
      path.join(directory, fixture),
    )
  }
  console.log(
    `Prepared Node ${version}: ${Object.keys(dependencies)
      .filter((name) => name.startsWith("@mcansh/"))
      .join(", ")}`,
  )
}

// Independently exercise the packed matcher against each supported Vitest major.
// The minimum-Node matrix above otherwise only exercises Vitest 3.
const matcherPackage = packages.find(
  (pkg) => pkg.name === "@mcansh/vitest-response-matchers",
)
assert.ok(matcherPackage)
const vitestVersions = ["3.2.4", "4.0.0", "4.1.12", "5.0.0", "5.1.2"]
for (let version of vitestVersions) {
  assert.ok(semver.satisfies(version, matchersVitest))
  let directory = path.join(output, "vitest", version)
  mkdirSync(directory, { recursive: true })
  copyFileSync(
    path.join(tarballs, matcherPackage.filename),
    path.join(directory, matcherPackage.filename),
  )
  let dependencies = {
    [matcherPackage.name]: `file:./${matcherPackage.filename}`,
    vitest: version,
    typescript: "5.9.3",
    "@types/node": "24.0.0",
  }
  if (version.startsWith("3.")) dependencies.vite = "6.4.3"
  // Vitest 4.0.0 predates the Vite 7.3 module runner RPC changes.
  if (version === "4.0.0") dependencies.vite = "7.1.12"
  writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify(
      {
        name: "matcher-compatibility-tests",
        private: true,
        type: "module",
        dependencies,
      },
      null,
      2,
    ) + "\n",
  )
  for (let fixture of [
    "registration.test.mjs",
    "consumer-types.ts",
    "vitest.config.mjs",
  ]) {
    copyFileSync(
      path.join(import.meta.dirname, fixture),
      path.join(directory, fixture),
    )
  }
  let tsconfig = JSON.parse(
    readFileSync(path.join(import.meta.dirname, "tsconfig.json"), "utf8"),
  )
  // Check the emitted augmentation itself rather than suppressing TS2428.
  tsconfig.compilerOptions.skipLibCheck = false
  writeFileSync(
    path.join(directory, "tsconfig.json"),
    JSON.stringify(tsconfig, null, 2) + "\n",
  )
}

writeFileSync(path.join(output, "matrix.json"), JSON.stringify(versions) + "\n")
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `node=${JSON.stringify(versions)}\nvitest=${JSON.stringify(vitestVersions)}\n`,
  )
}
console.log(
  `Run npm install --ignore-scripts --engine-strict and the two test commands inside each ${output}/<version> directory.`,
)
