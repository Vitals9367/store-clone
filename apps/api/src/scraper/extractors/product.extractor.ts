import { Injectable } from "@nestjs/common";
import type { ProductData } from "@api/scraper/dto/store-extract.dto";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

@Injectable()
export class ProductExtractor {
  async extract(productJsonUrl: string): Promise<ProductData | null> {
    try {
      const res = await fetch(productJsonUrl, { headers: { "User-Agent": UA } });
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

function parseProductData(p: Record<string, unknown>): ProductData {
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
