import { Injectable } from "@nestjs/common";
import type { ProductData } from "@api/scraper/dto/store-extract.dto";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

@Injectable()
export class ProductExtractor {
  async extract(productPageUrl: string): Promise<ProductData | null> {
    const jsonUrl = buildProductJsonUrl(productPageUrl);
    try {
      const res = await fetch(jsonUrl, { headers: { "User-Agent": UA } });
      if (!res.ok) return null;
      const raw = (await res.json()) as { product?: Record<string, unknown> };
      const p = raw.product;
      if (!p) return null;
      return parseProductData(p);
    } catch {
      return null;
    }
  }
}

export function buildProductJsonUrl(productPageUrl: string): string {
  const handle = productPageUrl.split("?")[0]!.replace(/\/+$/, "");
  return handle + ".json";
}

export function parseProductData(p: Record<string, unknown>): ProductData {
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
}
