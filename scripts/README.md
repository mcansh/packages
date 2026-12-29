# Release checks

Run `pnpm run test:release` from the repository root to test versioning and
publishing with temporary packages. The publish tests use npm's dry run.

Run `node --test scripts/release-workflow.spec.mjs` to check release branches,
publication conditions and the Changesets inputs. The test reads `action.yml`
from GitHub at the commit pinned in the workflow. It never runs the action.
