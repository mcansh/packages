import Fsp from "node:fs/promises";
import Path from "node:path";

export type TemporaryFile = {
  filePath: string;
  contents: string;
};

type Options = {
  parentDirectory?: string;
  prefix?: string;
};

type Files = [TemporaryFile, ...TemporaryFile[]];

function isFileExistsError(
  error: unknown,
): error is NodeJS.ErrnoException & { path?: string } {
  return error instanceof Error && "code" in error && error.code === "EEXIST";
}

export async function createTemporaryFiles(
  ...args: Files | [options: Options, ...Files]
) {
  const [first = {}, ...rest] = args;
  const startsWithFile = "filePath" in first;
  const options = startsWithFile ? {} : first;
  const files = startsWithFile ? [first, ...rest] : rest;
  if (files.length === 0) {
    throw new TypeError("Expected at least one file");
  }

  const { parentDirectory = ".", prefix = "tmp-" } = options;
  if (!prefix || prefix === "." || prefix === ".." || /[\\/:\0]/.test(prefix)) {
    throw new TypeError("Invalid temporary directory prefix");
  }

  const paths = new Set<string>();
  const inputs = files.map(({ filePath, contents }) => {
    const relative = Path.normalize(filePath);
    if (
      Path.parse(relative).root ||
      relative === "." ||
      relative === ".." ||
      relative.startsWith(`..${Path.sep}`) ||
      relative.endsWith(Path.sep) ||
      relative.includes("\0")
    ) {
      throw new TypeError(`Invalid temporary file path: ${filePath}`);
    }
    if (paths.has(relative)) {
      throw new TypeError(`Duplicate temporary file path: ${filePath}`);
    }
    paths.add(relative);
    return { filePath: relative, contents };
  });

  const directory = await Fsp.mkdtemp(Path.resolve(parentDirectory, prefix));
  let cleanup: Promise<void> | undefined;

  const writes = inputs.map(async (file) => {
    const destination = Path.join(directory, file.filePath);
    await Fsp.mkdir(Path.dirname(destination), { recursive: true });
    await Fsp.writeFile(destination, file.contents, { flag: "wx" });
    return destination;
  });

  let destinations: string[];
  try {
    destinations = await Promise.all(writes);
  } catch (error) {
    await Promise.allSettled(writes);
    await Fsp.rm(directory, { recursive: true, force: true });
    if (isFileExistsError(error)) {
      let failed = inputs.find(
        (file) => Path.join(directory, file.filePath) === error.path,
      );
      throw new TypeError(
        `Duplicate temporary file path: ${failed?.filePath ?? error.path}`,
      );
    }
    throw error;
  }

  return {
    directory,
    files: destinations,
    [Symbol.asyncDispose]() {
      cleanup ??= Fsp.rm(directory, {
        recursive: true,
        force: true,
        maxRetries: 3,
        retryDelay: 100,
      }).catch((error) => {
        cleanup = undefined;
        throw error;
      });
      return cleanup;
    },
  };
}
