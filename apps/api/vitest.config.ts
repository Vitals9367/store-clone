import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths({ projects: ["./tsconfig.test.json"] })],
  test: {
    include: ["test/**/*.spec.ts", "src/**/*.spec.ts"],
    exclude: ["test/live-extract.spec.ts", "dist/**", "node_modules/**"],
  },
});
