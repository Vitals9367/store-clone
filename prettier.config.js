import base from "./tooling/prettier-config/base.js";

/**
 * Shared @tooling/prettier-config, minus the Tailwind plugin — this repo has no
 * Tailwind, and the plugin errors without a tailwind config. Import sorting kept.
 *
 * @type {import("prettier").Config}
 */
export default {
  ...base,
  plugins: ["@ianvs/prettier-plugin-sort-imports"],
  tailwindConfig: undefined,
};
