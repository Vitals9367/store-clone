import { Injectable } from "@nestjs/common";
import type { Typography } from "@api/scraper/dto/store-extract.dto";
import type { NodeTree } from "@api/scraper/dto/node-tree.dto";

@Injectable()
export class TypographyExtractor {
  extract(nodeTree: NodeTree): Typography {
    const vars = collectRootVars(nodeTree.cssBundle);

    const headingFamilyRaw = vars.get("--heading-font-family") ?? null;
    const bodyFamilyRaw = vars.get("--text-font-family") ?? null;
    const baseSize = vars.get("--base-font-size") ?? null;
    const headingWeight = vars.get("--heading-font-weight") ?? null;
    const bodyWeight = vars.get("--text-font-weight") ?? null;
    const boldWeight = vars.get("--text-font-bold-weight") ?? null;

    const headingStack = parseFontStack(headingFamilyRaw);
    const bodyStack = parseFontStack(bodyFamilyRaw);

    return {
      headingFamily: headingStack[0] ?? null,
      bodyFamily: bodyStack[0] ?? null,
      baseSize,
      headingStack,
      bodyStack,
      webFontRefs: extractFontFamiliesFromFontFaces(nodeTree.cssBundle),
      weights: [...new Set([headingWeight, bodyWeight, boldWeight].filter((w): w is string => w !== null))],
    };
  }
}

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
      if (!result.has(name)) result.set(name, value);
    }
  }

  return result;
}

function extractFontFamiliesFromFontFaces(css: string): string[] {
  const families = new Set<string>();
  for (const block of css.match(/@font-face\s*\{[^}]*\}/gi) ?? []) {
    const m = /font-family:\s*([^;]+)/i.exec(block);
    if (!m) continue;
    const family = m[1]!.trim().replace(/^['"]|['"]$/g, "").trim();
    if (family) families.add(family);
  }
  return [...families];
}

function parseFontStack(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((f) => f.trim().replace(/^['"]|['"]$/g, "").trim())
    .filter(Boolean);
}
