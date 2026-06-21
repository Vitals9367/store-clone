import { Injectable } from "@nestjs/common";
import { Liquid } from "liquidjs";
import type { PageDocument } from "@api/cloner/models/PageDocument";
import { LiquidConverter } from "@api/cloner/services/LiquidConverter";

@Injectable()
export class LiquidRenderer {
  private readonly engine = new Liquid({ strictVariables: false, strictFilters: false });

  constructor(private readonly converter: LiquidConverter) {}

  async render(doc: PageDocument): Promise<string> {
    const { liquid: rawLiquid, css } = this.converter.convert(doc);

    // Strip {% schema %}...{% endschema %} — Shopify-only tag not supported by liquidjs
    // Also strip {{ '*.css' | asset_url | stylesheet_tag }} — Shopify CDN filter, CSS is inlined
    const liquid = rawLiquid
      .replace(/\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/g, "")
      .replace(/\{\{\s*'[^']*\.css'\s*\|[^}]*stylesheet_tag[^}]*\}\}/g, "");

    const product = doc.product
      ? {
          title: doc.product.title ?? "",
          vendor: doc.product.vendor ?? "",
          featured_image: doc.product.featuredImage ?? "",
          images: doc.product.images ?? [],
          price: doc.product.price ?? "0.00",
          variants: [],
          options: doc.product.options ?? [],
        }
      : {};

    const sectionHtml = await this.engine.parseAndRender(liquid, { product });

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(doc.product?.title ?? doc.slug)}</title>
<style>
${css}
</style>
</head>
<body>
${sectionHtml}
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
