import type { TreeNode } from "@api/scrapers/dto/tree-node.dto";
import { escapeHtml } from "@api/common/utils/html.util";
import {
  LIQUID_EXPR_OPEN_REGEX,
  LIQUID_EXPR_CLOSE_REGEX,
  LIQUID_TAG_OPEN_REGEX,
  LIQUID_TAG_CLOSE_REGEX,
} from "@api/common/regex";

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

export function nodeToLiquid(node: TreeNode): string {
  switch (node.kind) {
    case "text":
      return escapeHtml(node.text)
        .replace(LIQUID_EXPR_OPEN_REGEX, "{ {")
        .replace(LIQUID_EXPR_CLOSE_REGEX, "} }")
        .replace(LIQUID_TAG_OPEN_REGEX, "{ %")
        .replace(LIQUID_TAG_CLOSE_REGEX, "% }");

    case "element": {
      if (node.rawHtml !== undefined) return node.rawHtml;

      const tag = node.tag === "body" || node.tag === "html" ? "div" : node.tag;
      const attrs = Object.entries(node.attributes)
        .map(([k, v]) => `${k}="${escapeHtml(v)}"`)
        .join(" ");
      const open = attrs ? `<${tag} ${attrs}>` : `<${tag}>`;

      if (VOID_TAGS.has(tag)) return open;

      return `${open}${node.children.map(nodeToLiquid).join("")}</${tag}>`;
    }
  }
}
