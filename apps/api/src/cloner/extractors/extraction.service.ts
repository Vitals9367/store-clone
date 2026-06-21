import { Injectable } from "@nestjs/common";
import { ProductExtractor } from "@api/cloner/extractors/product.extractor";
import { ColorExtractor } from "@api/cloner/extractors/color.extractor";
import { TypographyExtractor } from "@api/cloner/extractors/typography.extractor";
import { MetaExtractor } from "@api/cloner/extractors/meta.extractor";
import type { NodeTree } from "@api/cloner/models/node-tree.model";
import type { StoreExtract } from "@api/cloner/models/store-extract.model";
import { slugFor } from "@api/common/utils/slug.util";

@Injectable()
export class ExtractionService {
  constructor(
    private readonly productExtractor: ProductExtractor,
    private readonly colorExtractor: ColorExtractor,
    private readonly typographyExtractor: TypographyExtractor,
    private readonly metaExtractor: MetaExtractor
  ) {}

  /**
   * Run all extractors over the captured node tree and return a complete StoreExtract.
   *
   * @param url      - The product page URL (used for product.json fetch + slug).
   * @param nodeTree - The structural node tree produced by CaptureFacade.
   * @param headHtml - Raw `<head>` HTML captured alongside the body (optional; defaults to "").
   */
  async extract(
    url: string,
    nodeTree: NodeTree,
    headHtml = nodeTree.headHtml ?? ""
  ): Promise<StoreExtract> {
    const slug = slugFor(url);
    const [product, colors, typography, meta] = await Promise.all([
      this.productExtractor.extract(url),
      Promise.resolve(this.colorExtractor.extract(nodeTree)),
      Promise.resolve(this.typographyExtractor.extract(nodeTree)),
      Promise.resolve(this.metaExtractor.extract(headHtml)),
    ]);

    return {
      source: url,
      slug,
      capturedAt: new Date().toISOString(),
      product,
      nodeTree,
      colors,
      typography,
      meta,
    };
  }
}
