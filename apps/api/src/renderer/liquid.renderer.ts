import { Injectable } from "@nestjs/common";
import { Liquid } from "liquidjs";
import type { NodeTree } from "@api/scraper/dto/node-tree.dto";
import type { ProductData } from "@api/scraper/dto/store-extract.dto";
import { LiquidConverter } from "@api/renderer/liquid.converter";
import type { ILiquidRenderer } from "@api/renderer/interfaces/liquid-renderer.interface";
import { slugFor } from "@api/common/utils/slug.util";

@Injectable()
export class LiquidRenderer implements ILiquidRenderer {
  private readonly engine = new Liquid({ strictVariables: false, strictFilters: false });

  constructor(private readonly converter: LiquidConverter) {}

  async render(doc: NodeTree, product?: ProductData | null): Promise<string> {
    const { liquid: rawLiquid, css } = this.converter.convert(doc);

    // Strip {% schema %}...{% endschema %} — Shopify-only tag not supported by liquidjs
    // Also strip {{ '*.css' | asset_url | stylesheet_tag }} — Shopify CDN filter, CSS is inlined
    const liquid = rawLiquid
      .replace(/\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/g, "")
      .replace(/\{\{\s*'[^']*\.css'\s*\|[^}]*stylesheet_tag[^}]*\}\}/g, "");

    const productCtx = product
      ? {
          title: product.title ?? "",
          vendor: product.vendor ?? "",
          featured_image: product.featuredImage ?? "",
          images: product.images ?? [],
          price: product.price ?? "0.00",
          variants: [],
          options: product.options ?? [],
        }
      : {};

    const sectionHtml = await this.engine.parseAndRender(liquid, { product: productCtx });

    const externalScripts = (doc.scriptUrls ?? [])
      .map((u) => `<script src="${u}"></script>`)
      .join("\n");
    const inlineScripts = (doc.inlineScripts ?? [])
      .map((s) => `<script>${s}</script>`)
      .join("\n");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(product?.title ?? slugFor(doc.source))}</title>
<style>
${css}
</style>
</head>
<body>
${sectionHtml}
${externalScripts}
${inlineScripts}
</body>
</html>`;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
