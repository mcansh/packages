import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { matchesGlob } from "node:path"
import { test } from "node:test"

import { Evaluator, Lexer, Parser, data } from "@actions/expressions"
import { parse } from "yaml"

const workflow = parse(readFileSync(".github/workflows/release.yml", "utf8"))
const { release, comment } = workflow.jobs
const changesets = release.steps.find((step) =>
  step.uses?.startsWith("changesets/action@"),
)

test("only regular release branches trigger Changesets", () => {
  const patterns = workflow.on.push.branches
  for (const branch of [
    "release",
    "release-next",
    "dev",
    "release-experimental",
    "release-experimental-test",
    "release-manual",
    "release-manual-test",
  ]) {
    const match = patterns.findLast((pattern) =>
      matchesGlob(branch, pattern.replace(/^!/, "")),
    )
    assert.equal(
      Boolean(match && !match.startsWith("!")),
      branch === "release" || branch === "release-next",
      branch,
    )
  }
})

function evaluate(expression, context) {
  const source = expression.trim().replace(/^\$\{\{(.*)\}\}$/s, "$1")
  const { tokens } = new Lexer(source).lex()
  const tree = new Parser(tokens, Object.keys(context), []).parse()
  return new Evaluator(
    tree,
    JSON.parse(JSON.stringify(context), data.reviver),
  ).evaluate().value
}

test("release comments run only after a publication in mcansh/packages", () => {
  assert.deepEqual([comment.needs].flat(), ["release"])
  assert.ok(changesets.id)
  for (const repository of [
    "mcansh/packages",
    "mcansh/http-helmet",
    "fork/packages",
  ]) {
    const github = { repository }
    const canRelease = evaluate(release.if, { github })
    assert.equal(canRelease, repository === "mcansh/packages", repository)
    for (const published of ["true", "false", ""]) {
      const steps = { [changesets.id]: { outputs: { published } } }
      const output = evaluate(release.outputs.published, { steps })
      assert.equal(output, published)
      const needs = { release: { outputs: { published: output } } }
      assert.equal(
        canRelease && evaluate(comment.if, { github, needs }),
        repository === "mcansh/packages" && published === "true",
        `${repository} published=${published}`,
      )
    }
  }
})

test("the pinned Changesets action supports the release scripts and published output", async () => {
  const [, revision] = changesets.uses.split("@")
  assert.match(revision, /^[a-f0-9]{40}$/)
  const response = await fetch(
    `https://raw.githubusercontent.com/changesets/action/${revision}/action.yml`,
    { signal: AbortSignal.timeout(15000) },
  )
  assert.ok(
    response.ok,
    `Changesets action metadata returned HTTP ${response.status}`,
  )
  const { inputs, outputs } = parse(await response.text())
  for (const name of Object.keys(changesets.with)) {
    assert.ok(Object.hasOwn(inputs, name), `Unknown Changesets input: ${name}`)
  }
  assert.ok(outputs.published)
  assert.equal(changesets.with["version-script"], "pnpm run changeset:version")
  assert.equal(changesets.with["publish-script"], "pnpm run changeset:release")
})
