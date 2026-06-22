import { CSS_ROOT_BLOCK_REGEX, CSS_CUSTOM_PROP_REGEX } from "@api/common/regex";

export function collectRootVars(css: string): Map<string, string> {
  const vars = new Map<string, string>();

  for (const [, block] of css.matchAll(CSS_ROOT_BLOCK_REGEX)) {
    for (const [, name, value] of block!.matchAll(CSS_CUSTOM_PROP_REGEX)) {
      const key = name!.trim();
      if (!vars.has(key)) vars.set(key, value!.trim());
    }
  }

  return vars;
}
