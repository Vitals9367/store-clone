import { Injectable } from "@nestjs/common";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import type { Asset, PageDocument } from "../models/PageDocument";
import { ClonerPaths } from "../cloner-paths.service";
import { WIDGETS_RUNTIME } from "../runtime/widgetsRuntime";
import { VOID_TAGS, attrsToString, escapeHtmlText, pseudoRule } from "./markup";

export interface LiquidTheme {
  sectionPath: string;
  cssPath: string;
  templatePath: string;
}

/**
 * Stage 3: PageDocument -> a drop-in Shopify section.
 *
 * Emits theme/sections/<slug>.liquid (markup + {% schema %}), a linked
 * theme/assets/<slug>.css, and theme/templates/product.<slug>.json so
 * {{ product }} resolves. Product-bound nodes become {{ product.* }};
 * image/CSS refs point back at the original Shopify CDN URLs.
 */
@Injectable()
export class LiquidConverter {
  constructor(private paths: ClonerPaths) {}

  convert(doc: PageDocument): { liquid: string; css: string; template: string } {
    const localToOriginal = this.reverseAssetMap(doc.assets);
    const pseudoRules: string[] = [];
    const body = this.renderNode(doc, doc.root, pseudoRules, localToOriginal);

    const css = [
      doc.fonts.map((f) => this.toRemote(f.cssText, localToOriginal)).join("\n"),
      this.toRemote(doc.cssBundle, localToOriginal),
      pseudoRules.join("\n"),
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

  /** Write the three files under theme/ and return their paths. */
  convertFromFile(slug: string): LiquidTheme {
    const doc: PageDocument = JSON.parse(readFileSync(this.paths.sample(slug), "utf8"));
    const { liquid, css, template } = this.convert(doc);

    const themeDir = this.paths.themeDir();
    mkdirSync(join(themeDir, "sections"), { recursive: true });
    mkdirSync(join(themeDir, "assets"), { recursive: true });
    mkdirSync(join(themeDir, "templates"), { recursive: true });

    const sectionPath = join(themeDir, "sections", `${slug}.liquid`);
    const cssPath = join(themeDir, "assets", `${slug}.css`);
    const templatePath = join(themeDir, "templates", `product.${slug}.json`);
    writeFileSync(sectionPath, liquid);
    writeFileSync(cssPath, css);
    writeFileSync(templatePath, template);

    return { sectionPath, cssPath, templatePath };
  }

  private renderNode(
    doc: PageDocument,
    id: string,
    pseudoRules: string[],
    localToOriginal: Map<string, string>
  ): string {
    const node = doc.nodes[id];
    if (!node) return "";

    if (node.kind === "text") {
      if (node.binding?.kind === "text") return `{{ ${node.binding.expr} }}`;
      return liquidSafeText(node.text ?? "");
    }
    if (node.rawHtml) return node.rawHtml;

    // The captured root is <body>; a section can't nest a <body>/<html>, so
    // render those as a wrapper <div> (keeping classes for class-based CSS).
    const rawTag = node.tag ?? "div";
    const tag = rawTag === "body" || rawTag === "html" ? "div" : rawTag;
    const attrs = { ...(node.attributes ?? {}) };

    // Image src: bound -> {{ product.* }}; otherwise point at Shopify CDN.
    if (tag === "img" && node.binding?.kind === "src") {
      attrs["src"] = `{{ ${node.binding.expr} }}`;
      delete attrs["srcset"]; // single dynamic src is enough
    } else {
      // Map every local asset ref (img/source/video src, poster, srcset) back
      // to its original Shopify CDN URL — they load directly in-theme.
      if (attrs["src"]) attrs["src"] = this.remoteOf(attrs["src"], localToOriginal);
      if (attrs["poster"]) attrs["poster"] = this.remoteOf(attrs["poster"], localToOriginal);
      if (attrs["srcset"]) attrs["srcset"] = this.remoteSrcset(attrs["srcset"], localToOriginal);
    }
    if (attrs["style"]) attrs["style"] = this.toRemote(attrs["style"], localToOriginal);

    if (node.pseudo) {
      const cloneId = `clone-${id}`;
      attrs["data-clone-id"] = cloneId;
      if (node.pseudo.before) pseudoRules.push(pseudoRule(cloneId, "before", node.pseudo.before));
      if (node.pseudo.after) pseudoRules.push(pseudoRule(cloneId, "after", node.pseudo.after));
    }

    const attrStr = attrsToString(attrs);
    const open = attrStr ? `<${tag} ${attrStr}>` : `<${tag}>`;
    if (VOID_TAGS.has(tag)) return open;

    const inner = (node.children ?? [])
      .map((c) => this.renderNode(doc, c, pseudoRules, localToOriginal))
      .join("");
    return `${open}${inner}</${tag}>`;
  }

  /** Map local asset path -> original (Shopify CDN) URL. */
  private reverseAssetMap(assets: Record<string, Asset>): Map<string, string> {
    const map = new Map<string, string>();
    for (const a of Object.values(assets)) map.set(a.localPath, a.originalUrl);
    return map;
  }

  private remoteOf(ref: string, map: Map<string, string>): string {
    return map.get(ref) ?? ref;
  }

  private remoteSrcset(srcset: string, map: Map<string, string>): string {
    return srcset
      .split(",")
      .map((part) => {
        const [u, ...rest] = part.trim().split(/\s+/);
        return [u ? this.remoteOf(u, map) : u, ...rest].join(" ");
      })
      .join(", ");
  }

  /** Replace any local asset path inside a CSS/style string with its CDN URL. */
  private toRemote(text: string, map: Map<string, string>): string {
    return text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
      const remote = map.get(ref);
      return remote ? `url(${q}${remote}${q})` : m;
    });
  }

  private schema(doc: PageDocument): object {
    return {
      name: `Cloned: ${doc.product?.title ?? doc.slug}`.slice(0, 25),
      settings: [],
      presets: [{ name: `Cloned ${doc.slug}`.slice(0, 25) }],
    };
  }
}

/** Escape Liquid-significant sequences in static captured text. */
function liquidSafeText(text: string): string {
  return escapeHtmlText(text)
    .replace(/\{\{/g, "{ {")
    .replace(/\}\}/g, "} }")
    .replace(/\{%/g, "{ %")
    .replace(/%\}/g, "% }");
}
