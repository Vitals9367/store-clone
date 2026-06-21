import { Injectable } from "@nestjs/common";
import type { ColorToken } from "@api/scraper/dto/store-extract.dto";
import type { NodeTree } from "@api/scraper/dto/node-tree.dto";

@Injectable()
export class ColorExtractor {
  extract(nodeTree: NodeTree): ColorToken[] {
    const rawVars = collectRootVars(nodeTree.cssBundle);
    const tokens: ColorToken[] = [];
    const seen = new Set<string>();

    for (const [rawName, value] of rawVars) {
      const hex = toHex(value);
      if (!hex) continue;

      const name = rawName.replace(/^--root-/, "--");
      const role = inferRole(name);

      const key = `${hex}|${role}`;
      if (seen.has(key)) continue;
      seen.add(key);

      tokens.push({ hex, role, name });
    }

    return tokens;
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

function toHex(value: string): string | null {
  const parts = value.split(",").map((s) => s.trim());
  if (parts.length !== 3) return null;

  const nums = parts.map(Number);
  if (nums.some((n) => isNaN(n) || n < 0 || n > 255)) return null;

  return "#" + nums.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
}

function inferRole(varName: string): string {
  let name = varName.replace(/^--/, "");
  name = name.replace(/-color$/, "") || name.replace(/^--/, "");
  return name.replace(/-/g, "_");
}
