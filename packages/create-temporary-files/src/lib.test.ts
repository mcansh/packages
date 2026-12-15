import Fsp from "node:fs/promises";
import Path from "node:path";
import { expect, it, vi } from "vitest";
import { createTemporaryFiles } from "./lib";

it("delegates transient retries to Node in one scope-exit disposal", async () => {
  const remove = vi.spyOn(Fsp, "rm");
  try {
    let directory: string;
    {
      await using tmp = await createTemporaryFiles({
        filePath: "file",
        contents: "ok",
      });
      directory = tmp.directory;
    }
    expect(remove).toHaveBeenCalledExactlyOnceWith(directory, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
    await expect(Fsp.stat(directory)).rejects.toMatchObject({ code: "ENOENT" });
  } finally {
    remove.mockRestore();
  }
});

it("shares a failed disposal and retries on the next call", async () => {
  const tmp = await createTemporaryFiles({ filePath: "file", contents: "ok" });
  const error = new Error("temporary removal failure");
  const remove = vi.spyOn(Fsp, "rm").mockRejectedValueOnce(error);
  try {
    const first = tmp[Symbol.asyncDispose]();
    expect(tmp[Symbol.asyncDispose]()).toBe(first);
    await expect(first).rejects.toBe(error);
    expect(await Fsp.readdir(tmp.directory)).toEqual(["file"]);

    await tmp[Symbol.asyncDispose]();
    await expect(Fsp.stat(tmp.directory)).rejects.toMatchObject({
      code: "ENOENT",
    });
    await tmp[Symbol.asyncDispose]();
    expect(remove).toHaveBeenCalledTimes(2);
  } finally {
    remove.mockRestore();
    await Fsp.rm(tmp.directory, { recursive: true, force: true });
  }
});

it("creates temporary files and cleans them up", async () => {
  let directoryPath: string;

  {
    await using tmp = await createTemporaryFiles(
      {
        filePath: "file.txt",
        contents: "Hello, world!",
      },
      {
        filePath: "nested/dir/file.txt",
        contents: "Nested file",
      },
    );

    expect(tmp.files).toEqual([
      Path.join(tmp.directory, "file.txt"),
      Path.join(tmp.directory, "nested/dir/file.txt"),
    ]);

    directoryPath = tmp.directory;

    const fileContents = await Fsp.readFile(
      Path.join(tmp.directory, "file.txt"),
      "utf8",
    );
    expect(fileContents).toBe("Hello, world!");

    const nestedFileContents = await Fsp.readFile(
      Path.join(tmp.directory, "nested/dir/file.txt"),
      "utf8",
    );
    expect(nestedFileContents).toBe("Nested file");
  }

  await expect(Fsp.readdir(directoryPath)).rejects.toThrow();
});

it("automatically cleans up in the event of a file write error", async () => {
  vi.spyOn(Fsp, "writeFile").mockRejectedValueOnce(new Error("Mocked error"));

  expect(async () => {
    await createTemporaryFiles({
      filePath: "file.txt",
      contents: "Hello, world!",
    });
  }).rejects.toThrow();
});

it("keeps absolute paths and safely disposes more than once", async () => {
  const tmp = await createTemporaryFiles({
    filePath: "example",
    contents: "ok",
  });
  expect(Path.isAbsolute(tmp.directory)).toBe(true);
  expect(tmp.files).toEqual([Path.join(tmp.directory, "example")]);

  await Promise.all([tmp[Symbol.asyncDispose](), tmp[Symbol.asyncDispose]()]);
  await expect(Fsp.stat(tmp.directory)).rejects.toMatchObject({
    code: "ENOENT",
  });
  await tmp[Symbol.asyncDispose]();
});
