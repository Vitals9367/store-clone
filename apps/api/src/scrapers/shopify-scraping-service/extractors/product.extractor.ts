import { Injectable } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";
import type { ProductData } from "@api/scrapers/dto/product-data.dto";
import type { CaptureContext } from "@api/scrapers/capture-context";
import type { Extractor } from "@api/scrapers/extractor.interface";
import { parseJsonLd } from "@api/scrapers/shopify-scraping-service/utils/json-ld.util";
import {
  shopifyProductResponseSchema,
  jsonLdProductSchema,
} from "@api/scrapers/shopify-scraping-service/utils/product.schema";
import { ProductFetchException } from "@api/common/exceptions/scraping.exception";

@Injectable()
export class ProductExtractorService implements Extractor<ProductData | null> {
  constructor(private readonly http: HttpService) {}

  async extract(ctx: CaptureContext): Promise<ProductData | null> {
    if (ctx.productJsonUrl) {
      return this.fetchProduct(ctx.productJsonUrl);
    }

    return this.productFromJsonLd(ctx.head.jsonLdRaw);
  }

  private async fetchProduct(url: string): Promise<ProductData> {
    let data: unknown;

    try {
      ({ data } = await firstValueFrom(this.http.get(url)));
    } catch (cause) {
      throw new ProductFetchException(url, cause);
    }

    const result = shopifyProductResponseSchema.safeParse(data);
    if (!result.success) {
      throw new ProductFetchException(url, result.error);
    }

    if (!result.data.product) {
      throw new ProductFetchException(url, "response contained no product");
    }

    return result.data.product;
  }

  private productFromJsonLd(rawBlocks: string[]): ProductData | null {
    for (const block of parseJsonLd(rawBlocks)) {
      const result = jsonLdProductSchema.safeParse(block);
      if (result.success) {
        return result.data;
      }
    }
    return null;
  }
}
