import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/config/**"],
      thresholds: {
        // Estimation engine requires 100% branch coverage (Section 13.5).
        "src/lib/estimator/engine.ts": { branches: 100 },
      },
    },
  },
});
