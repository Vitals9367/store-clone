import { Injectable } from "@nestjs/common";
import type { Typography } from "@api/scraper/models/store-extract.model";
import type { NodeTree } from "@api/scraper/models/node-tree.model";

/**
 * Extracts typography configuration from the NodeTree's cssBundle.
 *
 * Reads CSS custom properties from `:root` blocks:
 *   --heading-font-family, --text-font-family, --base-font-size,
 *   --heading-font-weight, --text-font-weight, --text-font-bold-weight
 *
 * Web font references are derived from the cssBundle's @font-face declarations.
 */
@Injectable()
export class TypographyExtractor {
  extract(nodeTree: NodeTree): Typography {
    return extractTypography(nodeTree);
  }
}

/** Exported for unit testing without DI. */
export function extractTypography(nodeTree: NodeTree): Typography {
  const vars = collectRootVars(nodeTree.cssBundle);

  const headingFamilyRaw = vars.get("--heading-font-family") ?? null;
  const bodyFamilyRaw = vars.get("--text-font-family") ?? null;
  const baseSize = vars.get("--base-font-size") ?? null;
  const headingWeight = vars.get("--heading-font-weight") ?? null;
  const bodyWeight = vars.get("--text-font-weight") ?? null;
  const boldWeight = vars.get("--text-font-bold-weight") ?? null;

  // Build font stacks — split on comma, strip quotes per token
  const headingStack = parseFontStack(headingFamilyRaw);
  const bodyStack = parseFontStack(bodyFamilyRaw);

  // Primary family = first entry in the stack
  const headingFamily = headingStack[0] ?? null;
  const bodyFamily = bodyStack[0] ?? null;

  // Collect unique web font family names from the @font-face declarations
  const webFontRefs = extractFontFamiliesFromFontFaces(nodeTree.cssBundle);

  // Collect all distinct weights referenced
  const weights = [
    ...new Set(
      [headingWeight, bodyWeight, boldWeight]
        .filter((w): w is string => w !== null)
    ),
  ];

  return {
    headingFamily,
    bodyFamily,
    baseSize,
    headingStack,
    bodyStack,
    webFontRefs,
    weights,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract unique `font-family` values from every `@font-face` block in the CSS.
 * Quotes are stripped; order of first appearance is preserved.
 */
export function extractFontFamiliesFromFontFaces(css: string): string[] {
  const families = new Set<string>();
  for (const block of css.match(/@font-face\s*\{[^}]*\}/gi) ?? []) {
    const m = /font-family:\s*([^;]+)/i.exec(block);
    if (!m) continue;
    const family = m[1]!.trim().replace(/^['"]|['"]$/g, "").trim();
    if (family) families.add(family);
  }
  return [...families];
}

/** Parse the first `:root` block's variables (first block is highest priority). */
function collectRootVars(css: string): Map<string, string> {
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
      // First occurrence wins
      if (!result.has(name)) {
        result.set(name, value);
      }
    }
  }

  return result;
}

/**
 * Parse a CSS font-family value into a stack array.
 * Splits on commas, strips surrounding quotes from each token.
 * E.g. `"Playfair Display", serif` → ["Playfair Display", "serif"]
 */
function parseFontStack(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((f) => f.trim().replace(/^['"]|['"]$/g, "").trim())
    .filter(Boolean);
}
