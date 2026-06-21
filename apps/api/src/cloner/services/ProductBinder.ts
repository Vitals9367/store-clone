import { Injectable } from "@nestjs/common";
import type { ElementOrTextNode, ProductData } from "@api/cloner/models/node-tree.model";
import { UA } from "@api/cloner/services/http";

interface BindResult {
  product: ProductData | null;
  bindingCount: number;
}

/**
 * Fetches the Shopify product.json and wires captured nodes to Liquid product
 * objects by value-matching. Matched nodes get a `binding` the LiquidConverter
 * emits as `{{ product.* }}`. Best-effort: unmatched nodes stay static.
 */
@Injectable()
export class ProductBinder {
  async bind(url: string, nodes: Record<string, ElementOrTextNode>): Promise<BindResult> {
    const product = await this.fetchProduct(url);
    if (!product) return { product: null, bindingCount: 0 };

    let count = 0;
    const titleText = product.title?.trim();
    const vendorText = product.vendor?.trim();
    const featuredBase = baseName(product.featuredImage);
    const galleryBases = new Set(product.images.map(baseName).filter(Boolean));

    for (const node of Object.values(nodes)) {
      // Text bindings
      if (node.kind === "text" && node.text) {
        const t = node.text.trim();
        if (titleText && t === titleText) {
          node.binding = { kind: "text", expr: "product.title" };
          count++;
        } else if (vendorText && t === vendorText) {
          node.binding = { kind: "text", expr: "product.vendor" };
          count++;
        } else if (product.price && isPriceMatch(t, product.price)) {
          node.binding = { kind: "text", expr: "product.price | money" };
          count++;
        }
        continue;
      }

      // Image src bindings
      if (node.kind === "element" && node.tag === "img") {
        const srcBase = baseName(node.attributes?.["src"]);
        if (srcBase && srcBase === featuredBase) {
          node.binding = { kind: "src", expr: "product.featured_image | image_url: width: 1200" };
          count++;
        } else if (srcBase && galleryBases.has(srcBase)) {
          node.binding = { kind: "src", expr: "product.featured_image | image_url: width: 1200" };
          count++;
        }
      }
    }

    return { product, bindingCount: count };
  }

  private async fetchProduct(url: string): Promise<ProductData | null> {
    const jsonUrl = url.split("?")[0]!.replace(/\/+$/, "") + ".json";
    try {
      const res = await fetch(jsonUrl, { headers: { "User-Agent": UA } });
      if (!res.ok) return null;
      const raw = (await res.json()) as { product?: Record<string, unknown> };
      const p = raw.product;
      if (!p) return null;

      const variants = (p["variants"] as { price?: string }[]) ?? [];
      const images = ((p["images"] as { src?: string }[]) ?? [])
        .map((i) => i.src)
        .filter((s): s is string => !!s);

      return {
        title: (p["title"] as string) ?? null,
        vendor: (p["vendor"] as string) ?? null,
        price: variants[0]?.price ?? null,
        featuredImage: images[0] ?? null,
        images,
        options: ((p["options"] as { name: string; values: string[] }[]) ?? []).map((o) => ({
          name: o.name,
          values: o.values,
        })),
      };
    } catch {
      return null;
    }
  }
}

/** Filename without query/extension/size suffix, for matching CDN variants. */
function baseName(url: string | null | undefined): string {
  if (!url) return "";
  const path = url.split("?")[0]!.split("/").pop() ?? "";
  // Strip Shopify size suffix (_600x, _1024x1024) and extension.
  return path.replace(/\.[a-z0-9]+$/i, "").replace(/_\d+x\d*$/i, "");
}

/** Does the rendered text contain the product price number? */
function isPriceMatch(text: string, price: string): boolean {
  const num = parseFloat(price);
  if (isNaN(num)) return false;
  // Shopify price is in major units here (e.g. "26.00"); match "$26", "26.00", "26".
  const whole = String(Math.round(num));
  const cleaned = text.replace(/[^0-9.]/g, "");
  return /^[\s$€£]*\d/.test(text) && (cleaned === price || cleaned === whole || cleaned === num.toFixed(2));
}
