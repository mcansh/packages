# @mcansh/create-temporary-files

easily create temporary files and directories for testing purposes, which are automatically cleaned up after the test is complete.

If cleanup fails, the disposal promise rejects. Call `tmp[Symbol.asyncDispose]()` again to retry removal.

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
