# @mcansh/create-temporary-files

Create temporary files and directories for tests. `await using` calls the disposer once when the enclosing scope ends.

During disposal, Node automatically retries removal up to three times for `EBUSY`, `EMFILE`, `ENFILE`, `ENOTEMPTY`, and `EPERM`. It waits 100 ms, 200 ms, then 300 ms between attempts.

If removal still fails or another error occurs, disposal rejects and the error propagates out of the scope. If you keep a reference to the fixture, you can call `await tmp[Symbol.asyncDispose]()` again to start a new attempt.

```ts
import { createTemporaryFiles } from "@mcansh/create-temporary-files";

await using tmp = await createTemporaryFiles(
  {
    filePath: "file.txt",
    contents: "Hello, world!",
  },
  {
    contents: "Nested file",
    filePath: "some/nested/file.txt",
  },
);
```

`directory` and `files` contain absolute paths. Changing the working directory does not redirect cleanup. Repeated disposal shares the same cleanup operation.

If creation fails, `createTemporaryFiles` waits for the remaining operations and removes the temporary directory before rejecting.

Pass at least one file. The helper reads each path and its contents when called. `files` follows the input order.

Use relative file paths such as `nested/file.txt`. Absolute paths, directory names ending in a separator, and paths that resolve outside the temporary directory reject the entire batch before creation.

Each normalized path must be unique. For example, `file.txt` and `dir/../file.txt` conflict. Writes also fail if the filesystem treats two different names as the same file.
