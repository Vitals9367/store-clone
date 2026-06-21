import { Injectable } from "@nestjs/common";
import type { Asset, NodeTree, ElementOrTextNode } from "@api/cloner/models/node-tree.model";
import { WIDGETS_RUNTIME } from "@api/cloner/runtime/widgetsRuntime";
import { VOID_TAGS, attrsToString, escapeHtmlText, pseudoRule } from "@api/cloner/services/markup";
import { NodeTreeWalker } from "@api/cloner/services/NodeTreeWalker";

// Walks a node tree into Liquid markup, collecting pseudo-element rules.
class LiquidNodeWalker extends NodeTreeWalker<string> {
  readonly pseudoRules: string[] = [];

  constructor(private readonly localToOriginal: Map<string, string>) {
    super();
  }

  protected visitText(node: ElementOrTextNode): string {
    if (node.binding?.kind === "text") return `{{ ${node.binding.expr} }}`;
    return liquidSafeText(node.text ?? "");
  }

  protected visitRaw(node: ElementOrTextNode): string {
    return node.rawHtml ?? "";
  }

  protected visitElement(node: ElementOrTextNode, children: string[]): string {
    // A section can't nest <body>/<html>, so render the captured root as a div.
    const rawTag = node.tag ?? "div";
    const tag = rawTag === "body" || rawTag === "html" ? "div" : rawTag;
    const attrs = { ...(node.attributes ?? {}) };

    if (tag === "img" && node.binding?.kind === "src") {
      attrs["src"] = `{{ ${node.binding.expr} }}`;
      delete attrs["srcset"];
    } else {
      // Point local asset refs back at the original Shopify CDN URL.
      if (attrs["src"]) attrs["src"] = this.remoteOf(attrs["src"]);
      if (attrs["poster"]) attrs["poster"] = this.remoteOf(attrs["poster"]);
      if (attrs["srcset"]) attrs["srcset"] = this.remoteSrcset(attrs["srcset"]);
    }
    if (attrs["style"]) attrs["style"] = this.toRemote(attrs["style"]);

    if (node.pseudo) {
      const cloneId = `clone-${node.id}`;
      attrs["data-clone-id"] = cloneId;
      if (node.pseudo.before) this.pseudoRules.push(pseudoRule(cloneId, "before", node.pseudo.before));
      if (node.pseudo.after) this.pseudoRules.push(pseudoRule(cloneId, "after", node.pseudo.after));
    }

    const attrStr = attrsToString(attrs);
    const open = attrStr ? `<${tag} ${attrStr}>` : `<${tag}>`;
    if (VOID_TAGS.has(tag)) return open;

    return `${open}${children.join("")}</${tag}>`;
  }

  private remoteOf(ref: string): string {
    return this.localToOriginal.get(ref) ?? ref;
  }

  private remoteSrcset(srcset: string): string {
    return srcset
      .split(",")
      .map((part) => {
        const [u, ...rest] = part.trim().split(/\s+/);
        return [u ? this.remoteOf(u) : u, ...rest].join(" ");
      })
      .join(", ");
  }

  public toRemote(text: string): string {
    return text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
      const remote = this.localToOriginal.get(ref);
      return remote ? `url(${q}${remote}${q})` : m;
    });
  }
}

// NodeTree -> drop-in Shopify section (markup + {% schema %}, linked CSS, product bindings).
@Injectable()
export class LiquidConverter {
  convert(doc: NodeTree): { liquid: string; css: string; template: string } {
    const localToOriginal = this.reverseAssetMap(doc.assets);
    const walker = new LiquidNodeWalker(localToOriginal);
    const body = walker.walk(doc, doc.root);

    const css = [
      doc.fonts.map((f) => walker.toRemote(f.cssText)).join("\n"),
      walker.toRemote(doc.cssBundle),
      walker.pseudoRules.join("\n"),
      "html,body{margin:0}*,*::before,*::after{box-sizing:border-box}",
    ].join("\n\n");

    const liquid = `{{ '${doc.slug}.css' | asset_url | stylesheet_tag }}

<div class="cloned-page">
${body}
</div>

<script>${WIDGETS_RUNTIME}</script>

{% schema %}
${JSON.stringify(this.schema(doc), null, 2)}
{% endschema %}
`;

    const template = JSON.stringify(
      { sections: { main: { type: doc.slug } }, order: ["main"] },
      null,
      2
    );

    return { liquid, css, template };
  }

  private reverseAssetMap(assets: Record<string, Asset>): Map<string, string> {
    const map = new Map<string, string>();
    for (const a of Object.values(assets)) map.set(a.localPath, a.originalUrl);
    return map;
  }

  private schema(doc: NodeTree): object {
    return {
      name: `Cloned: ${doc.product?.title ?? doc.slug}`.slice(0, 25),
      settings: [],
      presets: [{ name: `Cloned ${doc.slug}`.slice(0, 25) }],
    };
  }
}

// Escape Liquid-significant sequences in static captured text.
function liquidSafeText(text: string): string {
  return escapeHtmlText(text)
    .replace(/\{\{/g, "{ {")
    .replace(/\}\}/g, "} }")
    .replace(/\{%/g, "{ %")
    .replace(/%\}/g, "% }");
}
