# @mcansh/create-temporary-files

## 2.0.0

### Major Changes

- 711eefd: Return absolute fixture paths and keep disposal tied to the original directory even when the working directory changes.

### Minor Changes

- 14e551b: Pass `parentDirectory` and `prefix` as optional settings before the files to choose where temporary directories are created and how they are named. Import the `TemporaryFile` type from the package root.

### Patch Changes

- e18c421: Verify published package entry points on their minimum Node.js runtimes.

  Correct create-temporary-files' Node.js requirement to >=20.4.0, the first release providing the Symbol.asyncDispose hook needed for cleanup.

- bebbc99: Drop the stale packageManager pin and the unused imports map.
- c4d4c1a: Reject duplicate normalized file paths and use exclusive writes to prevent filesystem aliases from overwriting fixtures.
- 5ef7577: Report a filesystem name collision in a new temporary directory as a duplicate path error, then remove the directory.
- 1d89e46: Validate every relative file path before creating fixtures. Reject paths that escape the temporary directory.
- 2eaa3e7: Capture fixture paths and contents before creation and return the actual destinations in input order.
- 33b635e: Wait for sibling writes before cleaning up a failed batch and rethrow the original error.

## 1.0.0

### Major Changes

- c7c8279: add create-temporary-files package
