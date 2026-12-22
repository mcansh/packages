import { defineConfig } from "tsdown"

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    client: "./src/client.ts",
    matchers: "./src/matchers/index.ts",
  },
  dts: true,
  plugins: [
    {
      name: "omit-bundled-client-dts",
      generateBundle(_options, bundle) {
        for (let fileName of Object.keys(bundle)) {
          if (fileName === "client.d.ts" || fileName.endsWith("/client.d.ts")) {
            delete bundle[fileName]
          }
        }
      },
    },
  ],
  copy: [{ from: "./src/client.ts", to: "./dist/client.d.ts" }],
  format: "esm",
  tsconfig: "tsconfig.json",
  sourcemap: true,
  clean: true,
  exports: true,
  publint: true,
  attw: { profile: "node16" },
  deps: { neverBundle: true },
  platform: "node",
  define: {
    "import.meta.vitest": "undefined",
  },
})
