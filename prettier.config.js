import base from "./tooling/prettier-config/base.js";

/** @type {import("prettier").Config} */
export default {
  ...base,
  plugins: ["@ianvs/prettier-plugin-sort-imports"],
  tailwindConfig: undefined,

  // NestJS-optimised import order:
  //   Node built-ins → NestJS → third-party → @api/* → relative
  importOrder: [
    "<BUILTIN_MODULES>",
    "",
    "^(@nestjs/(.*)$)|^(@nestjs$)",
    "",
    "<THIRD_PARTY_MODULES>",
    "",
    "^@api/(.*)$",
    "",
    "^[./]",
  ],
  importOrderSeparation: false,
  importOrderSortSpecifiers: true,
  importOrderCaseInsensitive: true,
};
