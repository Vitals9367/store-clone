// Uses the shared @tooling/eslint-config (same as the other projects).
// Run with `pnpm lint`. Not wired into the build gate yet — the shared config
// is type-checked and strict, so adopt its findings incrementally.
import base from "@tooling/eslint-config/base";

export default [
  { ignores: ["**/dist/**", "**/node_modules/**", "data/**", "out/**", "output/**", "theme/**"] },
  ...base,
];
