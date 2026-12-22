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

it("keeps absolute paths and safely disposes more than once", async () => {
  const tmp = await createTemporaryFiles({
    filePath: "example",
    contents: "ok",
  });
  expect(Path.isAbsolute(tmp.directory)).toBe(true);
  expect(Path.basename(tmp.directory)).toMatch(/^tmp-.+/);
  expect(tmp.files).toEqual([Path.join(tmp.directory, "example")]);

  await Promise.all([tmp[Symbol.asyncDispose](), tmp[Symbol.asyncDispose]()]);
  await expect(Fsp.stat(tmp.directory)).rejects.toMatchObject({
    code: "ENOENT",
  });
  await tmp[Symbol.asyncDispose]();
});

it("waits for sibling writes before cleaning up a failed batch", async () => {
  const error = new Error("write failed");
  const mkdir = Fsp.mkdir;
  const rm = Fsp.rm;
  let directory = "";
  let finished = false;
  const createDirectory = vi
    .spyOn(Fsp, "mkdir")
    .mockImplementation(async (path, options) => {
      directory = Path.dirname(String(path));
      if (Path.basename(String(path)) === "bad") throw error;
      await new Promise<void>((resolve) => setImmediate(resolve));
      const result = await mkdir(path, options);
      finished = true;
      return result;
    });
  const remove = vi
    .spyOn(Fsp, "rm")
    .mockImplementation(async (path, options) => {
      expect(finished).toBe(true);
      await rm(path, options);
    });
  try {
    await expect(
      createTemporaryFiles(
        { filePath: "bad/file", contents: "a" },
        { filePath: "late/file", contents: "b" },
      ),
    ).rejects.toBe(error);
    expect(directory).not.toBe("");
    await expect(Fsp.stat(directory)).rejects.toMatchObject({ code: "ENOENT" });
  } finally {
    createDirectory.mockRestore();
    remove.mockRestore();
  }
});

it("removes the directory after a write error", async () => {
  const error = new Error("write failed");
  const write = vi.spyOn(Fsp, "writeFile").mockRejectedValueOnce(error);
  try {
    await expect(
      createTemporaryFiles({ filePath: "file", contents: "a" }),
    ).rejects.toBe(error);
    const directory = Path.dirname(String(write.mock.calls[0]![0]));
    await expect(Fsp.stat(directory)).rejects.toMatchObject({ code: "ENOENT" });
  } finally {
    write.mockRestore();
  }
});

it("captures the input before the caller can mutate it", async () => {
  const file = { filePath: "before", contents: "original" };
  const pending = createTemporaryFiles(file);
  file.filePath = "after";
  file.contents = "changed";

  await using tmp = await pending;
  const path = Path.join(tmp.directory, "before");
  expect(tmp.files).toEqual([path]);
  expect(await Fsp.readFile(path, "utf8")).toBe("original");
});

it("requires at least one file at runtime", async () => {
  await expect(
    Reflect.apply(createTemporaryFiles, undefined, []),
  ).rejects.toThrow("Expected at least one file");
});

it.each([
  "",
  ".",
  "..",
  "../outside",
  "a/../../outside",
  "a/..",
  "dir/",
  "bad\0name",
  Path.resolve("outside"),
])("rejects %j before creating any fixtures", async (filePath) => {
  const create = vi
    .spyOn(Fsp, "mkdtemp")
    .mockRejectedValue(new Error("unexpected creation"));
  try {
    await expect(
      createTemporaryFiles(
        { filePath: "valid", contents: "a" },
        { filePath, contents: "b" },
      ),
    ).rejects.toThrow("Invalid temporary file path");
    expect(create).not.toHaveBeenCalled();
  } finally {
    create.mockRestore();
  }
});

it("allows harmless dot prefixes and normalized paths inside the root", async () => {
  await using tmp = await createTemporaryFiles({
    filePath: "nested/../..ok",
    contents: "ok",
  });
  expect(tmp.files).toEqual([Path.join(tmp.directory, "..ok")]);
});

it.each([
  ["Readme", "readme"],
  ["Foo/a", "foo/a"],
])(
  "reports a case-only collision of %j and %j as a duplicate when the filesystem cannot store both",
  async (first, second) => {
    await using parent = await createTemporaryFiles({
      filePath: "keep",
      contents: "",
    });
    try {
      await using tmp = await createTemporaryFiles(
        { parentDirectory: parent.directory },
        { filePath: first, contents: "a" },
        { filePath: second, contents: "b" },
      );
      expect(await Fsp.readFile(Path.join(tmp.directory, first), "utf8")).toBe(
        "a",
      );
      expect(await Fsp.readFile(Path.join(tmp.directory, second), "utf8")).toBe(
        "b",
      );
    } catch (error) {
      let namesAnInput =
        error instanceof TypeError &&
        (error.message ===
          `Duplicate temporary file path: ${Path.normalize(first)}` ||
          error.message ===
            `Duplicate temporary file path: ${Path.normalize(second)}`);
      if (!namesAnInput) throw error;
      expect(await Fsp.readdir(parent.directory)).toEqual(["keep"]);
    }
  },
);

it.each(["file", "./file", "dir/../file"])(
  "rejects duplicate destination %j before writing",
  async (filePath) => {
    const write = vi.spyOn(Fsp, "writeFile");
    try {
      await expect(
        createTemporaryFiles(
          { filePath: "file", contents: "first" },
          { filePath, contents: "second" },
        ),
      ).rejects.toThrow("Duplicate temporary file path");
      expect(write).not.toHaveBeenCalled();
    } finally {
      write.mockRestore();
    }
  },
);

it.each(["absolute", "relative"])(
  "creates a child under an existing %s parent and preserves its contents",
  async (kind) => {
    await using parent = await createTemporaryFiles({
      filePath: "keep",
      contents: "original",
    });
    const parentDirectory =
      kind === "absolute"
        ? parent.directory
        : Path.relative(process.cwd(), parent.directory);

    {
      await using tmp = await createTemporaryFiles(
        { parentDirectory },
        { filePath: "keep", contents: "child" },
        { filePath: "nested/file", contents: "second" },
      );
      expect(Path.dirname(tmp.directory)).toBe(parent.directory);
      expect(tmp.files).toEqual([
        Path.join(tmp.directory, "keep"),
        Path.join(tmp.directory, "nested/file"),
      ]);
      expect(await Fsp.readFile(tmp.files[0]!, "utf8")).toBe("child");
    }

    expect(await Fsp.readdir(parent.directory)).toEqual(["keep"]);
    expect(await Fsp.readFile(parent.files[0]!, "utf8")).toBe("original");
  },
);

it("does not create a missing parent", async () => {
  await using parent = await createTemporaryFiles({
    filePath: "keep",
    contents: "",
  });
  await expect(
    createTemporaryFiles(
      { parentDirectory: Path.join(parent.directory, "missing") },
      { filePath: "file", contents: "" },
    ),
  ).rejects.toMatchObject({ code: "ENOENT" });
  expect(await Fsp.readdir(parent.directory)).toEqual(["keep"]);
});

it("requires a file after the parent directory option", async () => {
  await expect(
    Reflect.apply(createTemporaryFiles, undefined, [{ parentDirectory: "." }]),
  ).rejects.toThrow("Expected at least one file");
});

it("supports a custom prefix with the default parent", async () => {
  await using tmp = await createTemporaryFiles(
    { prefix: "case-" },
    { filePath: "file", contents: "" },
  );
  expect(Path.dirname(tmp.directory)).toBe(process.cwd());
  expect(Path.basename(tmp.directory)).toMatch(/^case-.+/);
});

it("keeps sibling directories with the same prefix separate", async () => {
  await using parent = await createTemporaryFiles({
    filePath: "keep",
    contents: "",
  });
  const options = { parentDirectory: parent.directory, prefix: "test-" };
  const file = { filePath: "file", contents: "hello" };
  await using first = await createTemporaryFiles(options, file);
  {
    await using second = await createTemporaryFiles(options, file);
    expect(second.directory).not.toBe(first.directory);
    expect(Path.dirname(second.directory)).toBe(parent.directory);
    expect(Path.basename(second.directory)).toMatch(/^test-.+/);
  }
  expect(await Fsp.readFile(first.files[0]!, "utf8")).toBe("hello");
});

it.each([
  "",
  ".",
  "..",
  "../other",
  "nested/child",
  "nested\\child",
  "C:drive",
  "bad\0prefix",
])("rejects invalid prefix %j", async (prefix) => {
  await expect(
    createTemporaryFiles({ prefix }, { filePath: "file", contents: "" }),
  ).rejects.toThrow("Invalid temporary directory prefix");
});
