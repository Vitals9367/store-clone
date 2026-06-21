import base from "@tooling/eslint-config/base";

export default [
  { ignores: ["**/dist/**", "**/node_modules/**", "data/**", "out/**", "output/**", "theme/**"] },
  ...base,
  {
    // Enforce blank lines between class members so NestJS services/controllers
    // don't look squished.
    files: ["apps/api/src/**/*.ts"],
    rules: {
      "@typescript-eslint/lines-between-class-members": [
        "warn",
        "always",
        { exceptAfterSingleLine: true },
      ],
      "padding-line-between-statements": [
        "warn",
        { blankLine: "always", prev: "*", next: "return" },
        { blankLine: "always", prev: ["const", "let"], next: "*" },
        { blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
      ],
    },
  },
];
