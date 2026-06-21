import { Injectable } from "@nestjs/common";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import type { PageDocument } from "../models/PageDocument";
import { ClonerPaths } from "../cloner-paths.service";
import { WIDGETS_RUNTIME } from "../runtime/widgetsRuntime";
import { VOID_TAGS, attrsToString, escapeHtmlText, pseudoRule } from "./markup";

/**
 * Renders a PageDocument to a self-contained preview HTML page (local assets,
 * inlined CSS + fonts, widget runtime). Ignores Liquid bindings — that is the
 * LiquidConverter's job. This is the local preview / pixel-diff target.
 */
@Injectable()
export class HtmlRenderer {
  constructor(private paths: ClonerPaths) {}

  render(doc: PageDocument): string {
    const pseudoRules: string[] = [];
    const body = this.renderNode(doc, doc.root, pseudoRules);
    const fontCss = doc.fonts.map((f) => f.cssText).join("\n");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtmlText(this.title(doc))}</title>
<style id="clone-fonts">
${fontCss}
</style>
<style id="clone-theme">
${doc.cssBundle}
</style>
<style id="clone-pseudo">
${pseudoRules.join("\n")}
</style>
<style id="clone-reset">
  html,body{margin:0}
  *,*::before,*::after{box-sizing:border-box}
</style>
</head>
<body>
${body}
<script>${WIDGETS_RUNTIME}</script>
</body>
</html>`;
  }

  /** Render to output/<slug>.html and return the path. */
  renderFromFile(slug: string): string {
    const doc: PageDocument = JSON.parse(readFileSync(this.paths.sample(slug), "utf8"));
    mkdirSync(this.paths.outputDir(), { recursive: true });
    const out = this.paths.previewHtml(slug);
    writeFileSync(out, this.render(doc));
    return out;
  }

  private renderNode(doc: PageDocument, id: string, pseudoRules: string[]): string {
    const node = doc.nodes[id];
    if (!node) return "";
    if (node.kind === "text") return escapeHtmlText(node.text ?? "");
    if (node.rawHtml) return node.rawHtml;

    const tag = node.tag ?? "div";
    const attrs = { ...(node.attributes ?? {}) };

    if (node.pseudo) {
      const cloneId = `clone-${id}`;
      attrs["data-clone-id"] = cloneId;
      if (node.pseudo.before) pseudoRules.push(pseudoRule(cloneId, "before", node.pseudo.before));
      if (node.pseudo.after) pseudoRules.push(pseudoRule(cloneId, "after", node.pseudo.after));
    }

    const attrStr = attrsToString(attrs);
    const open = attrStr ? `<${tag} ${attrStr}>` : `<${tag}>`;
    if (VOID_TAGS.has(tag)) return open;

    const inner = (node.children ?? []).map((c) => this.renderNode(doc, c, pseudoRules)).join("");
    return `${open}${inner}</${tag}>`;
  }

  private title(doc: PageDocument): string {
    if (doc.product?.title) return doc.product.title;
    for (const node of Object.values(doc.nodes)) {
      if (node.tag === "h1") {
        const child = node.children?.[0];
        if (child && doc.nodes[child]?.text) return doc.nodes[child]!.text!;
      }
    }
    return doc.slug;
  }
}
