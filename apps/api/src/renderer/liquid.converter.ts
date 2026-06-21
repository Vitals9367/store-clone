import { Injectable } from "@nestjs/common";
import type { NodeTree, ElementOrTextNode } from "@api/scraper/dto/node-tree.dto";
import { VOID_TAGS, attrsToString, escapeHtmlText } from "@api/renderer/markup";
import { NodeTreeWalker } from "@api/renderer/node-tree.walker";
import type { ILiquidConverter } from "@api/renderer/interfaces/liquid-converter.interface";
import { slugFor } from "@api/common/utils/slug.util";

// Walks a node tree into Liquid markup, emitting captured URLs verbatim.
class LiquidNodeWalker extends NodeTreeWalker<string> {
  protected visitText(node: ElementOrTextNode): string {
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

    const attrStr = attrsToString(attrs);
    const open = attrStr ? `<${tag} ${attrStr}>` : `<${tag}>`;
    if (VOID_TAGS.has(tag)) return open;

    return `${open}${children.join("")}</${tag}>`;
  }
}

// NodeTree -> drop-in Shopify section (markup + {% schema %} + linked CSS).
@Injectable()
export class LiquidConverter implements ILiquidConverter {
  convert(doc: NodeTree): { liquid: string; css: string; template: string } {
    const slug = slugFor(doc.source);
    const walker = new LiquidNodeWalker();
    const body = walker.walk(doc, doc.root);

    const css = doc.cssBundle + "\nhtml,body{margin:0}*,*::before,*::after{box-sizing:border-box}";

    const liquid = `{{ '${slug}.css' | asset_url | stylesheet_tag }}

<div class="cloned-page">
${body}
</div>

{% schema %}
${JSON.stringify(this.schema(doc, slug), null, 2)}
{% endschema %}
`;

    const template = JSON.stringify(
      { sections: { main: { type: slug } }, order: ["main"] },
      null,
      2
    );

    return { liquid, css, template };
  }

  private schema(doc: NodeTree, slug: string): object {
    return {
      name: slug.slice(0, 25),
      settings: [],
      presets: [{ name: `Cloned ${slug}`.slice(0, 25) }],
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
