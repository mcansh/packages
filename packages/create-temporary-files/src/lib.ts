import Fsp from "node:fs/promises"
import Path from "node:path"

/**
 * @inline
 * @example
 * ```ts
 * import type { TemporaryFile } from "@mcansh/create-temporary-files"
 *
 * let fixture: TemporaryFile = {
 *   filePath: "src/index.ts",
 *   contents: "export const answer = 42",
 * }
 * ```
 */
export type TemporaryFile = {
  filePath: string
  contents: string
}

/** @inline */
type Options = {
  parentDirectory?: string
  prefix?: string
}

/** @inline */
type Files = [TemporaryFile, ...TemporaryFile[]]

/**
 * @example
 * ```ts
 * import { readFile } from "node:fs/promises"
 * import { createTemporaryFiles } from "@mcansh/create-temporary-files"
 *
 * await using tmp = await createTemporaryFiles(
 *   { prefix: "test-" },
 *   { filePath: "notes.txt", contents: "hello" },
 * )
 *
 * let text = await readFile(tmp.files[0], "utf8")
 * // text is "hello". The directory is removed when this scope ends.
 * ```
 */
export async function createTemporaryFiles(
  ...args: Files | [options: Options, ...Files]
) {
  let [first = {}, ...rest] = args
  let options: Options = {}
  let files: TemporaryFile[] = []
  if ("filePath" in first) {
    files = [first, ...rest]
  } else {
    options = first
    files = rest
  }
  if (files.length === 0) {
    throw new TypeError("Expected at least one file")
  }

  let { parentDirectory = ".", prefix = "tmp-" } = options
  if (!prefix || prefix === "." || prefix === ".." || /[\\/:\0]/.test(prefix)) {
    throw new TypeError("Invalid temporary directory prefix")
  }

  let paths = new Set<string>()
  let inputs = files.map(({ filePath, contents }) => {
    let relative = Path.normalize(filePath)
    if (
      Path.parse(relative).root ||
      relative === "." ||
      relative === ".." ||
      relative.startsWith(`..${Path.sep}`) ||
      relative.endsWith(Path.sep) ||
      relative.includes("\0")
    ) {
      throw new TypeError(`Invalid temporary file path: ${filePath}`)
    }
    if (paths.has(relative)) {
      throw new TypeError(`Duplicate temporary file path: ${filePath}`)
    }
    paths.add(relative)
    return { filePath: relative, contents }
  })

  let directory = await Fsp.mkdtemp(Path.resolve(parentDirectory, prefix))
  let cleanup: Promise<void> | undefined

  let writes = inputs.map(async (file) => {
    let destination = Path.join(directory, file.filePath)
    await Fsp.mkdir(Path.dirname(destination), { recursive: true })
    await Fsp.writeFile(destination, file.contents, { flag: "wx" })
    return destination
  })

  let destinations: string[]
  try {
    destinations = await Promise.all(writes)
  } catch (error) {
    await Promise.allSettled(writes)
    await Fsp.rm(directory, { recursive: true, force: true })
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      let failedPath = "path" in error ? error.path : undefined
      let failed = inputs.find(
        (file) => Path.join(directory, file.filePath) === failedPath,
      )
      throw new TypeError(
        `Duplicate temporary file path: ${failed?.filePath ?? failedPath}`,
      )
    }
    throw error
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
        cleanup = undefined
        throw error
      })
      return cleanup
    },
  }
}
