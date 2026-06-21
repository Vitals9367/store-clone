import { Injectable } from "@nestjs/common";
import { ProductExtractor } from "./product.extractor";
import { ColorExtractor } from "./color.extractor";
import { TypographyExtractor } from "./typography.extractor";
import { MetaExtractor } from "./meta.extractor";
import type { NodeTree } from "../models/node-tree.model";
import type { StoreExtract } from "../models/store-extract.model";

@Injectable()
export class ExtractionFacade {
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

function slugFor(url: string): string {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "").split(".")[0];
  const handle = u.pathname.split("/").filter(Boolean).pop() ?? "page";
  return `${host}-${handle}`;
}
