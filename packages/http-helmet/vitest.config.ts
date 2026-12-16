import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "http-helmet",
    setupFiles: ["./vitest.setup.ts"],
    environment: "happy-dom",
  },
});
