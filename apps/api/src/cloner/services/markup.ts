import type { PseudoStyle } from "@api/cloner/models/node-tree.model";

export const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

export function escapeAttr(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

export function escapeHtmlText(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Serialize an attribute map to a string. */
export function attrsToString(attrs: Record<string, string>): string {
  return Object.entries(attrs)
    .map(([k, v]) => `${k}="${escapeAttr(v)}"`)
    .join(" ");
}

/** Build a `[data-clone-id="x"]::before{...}` rule for a captured pseudo-element. */
export function pseudoRule(cloneId: string, which: "before" | "after", p: PseudoStyle): string {
  const decls = Object.entries(p.css)
    .filter(([, v]) => v && v !== "normal" && v !== "auto")
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return `[data-clone-id="${cloneId}"]::${which}{${decls}}`;
}
