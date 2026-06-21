import { Injectable } from "@nestjs/common";
import type { ColorToken } from "@api/scraper/models/store-extract.model";
import type { NodeTree } from "@api/scraper/models/node-tree.model";

/**
 * Extracts a clean color palette from CSS custom properties defined in `:root` blocks.
 *
 * Shopify themes often declare duplicate `--root-*` variants alongside the canonical
 * `--<name>` property. This extractor:
 *  1. Collects all custom properties from all `:root` blocks in the cssBundle.
 *  2. Strips the `root-` prefix from `--root-*` variables so they resolve to the same
 *     logical name as their canonical counterpart.
 *  3. Converts `r, g, b` triplets to `#rrggbb` hex strings.
 *  4. Deduplicates tokens where hex+role are identical (keeps first occurrence).
 *  5. Infers a human-readable semantic role from the variable name.
 */
@Injectable()
export class ColorExtractor {
  extract(_nodeTree: NodeTree): ColorToken[] {
    const css = _nodeTree.cssBundle;
    return extractColors(css);
  }
}

/** Exported for unit testing without DI. */
export function extractColors(cssBundle: string): ColorToken[] {
  const rawVars = collectRootVars(cssBundle);
  const tokens: ColorToken[] = [];
  const seen = new Set<string>(); // hex|role dedup key

  for (const [rawName, value] of rawVars) {
    const hex = toHex(value);
    if (!hex) continue;

    // Strip --root- prefix so it merges with the canonical property
    const name = rawName.replace(/^--root-/, "--");
    const role = inferRole(name);

    const key = `${hex}|${role}`;
    if (seen.has(key)) continue;
    seen.add(key);

    tokens.push({ hex, role, name });
  }

  return tokens;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Parse all `:root { ... }` blocks and return a map of variable name → raw value. */
function collectRootVars(css: string): Map<string, string> {
  // Use a Map so later blocks can override earlier ones (cascade).
  // But for dedup we want first-wins per logical name, so we iterate
  // all blocks and collect all declarations.
  const result = new Map<string, string>();
  const rootBlockRe = /:root\s*\{([^}]*)\}/g;
  let match: RegExpExecArray | null;

  while ((match = rootBlockRe.exec(css)) !== null) {
    const block = match[1]!;
    const propRe = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let prop: RegExpExecArray | null;
    while ((prop = propRe.exec(block)) !== null) {
      const name = prop[1]!.trim();
      const value = prop[2]!.trim();
      // First occurrence wins (the primary :root block takes precedence)
      if (!result.has(name)) {
        result.set(name, value);
      }
    }
  }

  return result;
}

/** Convert a `r, g, b` triplet string to `#rrggbb`. Returns null if not RGB. */
function toHex(value: string): string | null {
  const parts = value.split(",").map((s) => s.trim());
  if (parts.length !== 3) return null;

  const nums = parts.map(Number);
  if (nums.some((n) => isNaN(n) || n < 0 || n > 255)) return null;

  return (
    "#" +
    nums
      .map((n) => Math.round(n).toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Infer a human-readable semantic role from a CSS variable name.
 * Examples:
 *   --heading-color        → "heading"
 *   --primary-button-text-color  → "primary_button_text"
 *   --background           → "background"
 */
function inferRole(varName: string): string {
  // Strip leading `--` and trailing `-color` / `-background` suffixes
  let name = varName.replace(/^--/, "");

  // Remove trailing `-color` (keep if the whole name IS just "color")
  name = name.replace(/-color$/, "") || name.replace(/^--/, "");

  // Normalise separators to underscores for readability
  return name.replace(/-/g, "_");
}
