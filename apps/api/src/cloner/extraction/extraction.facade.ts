import { Injectable } from "@nestjs/common";
import { ProductExtractor } from "./product.extractor";
import type { NodeTree } from "../models/node-tree.model";
import type { StoreExtract } from "../models/store-extract.model";

@Injectable()
export class ExtractionFacade {
  constructor(private readonly productExtractor: ProductExtractor) {}

  async extract(url: string, nodeTree: NodeTree): Promise<StoreExtract> {
    const slug = slugFor(url);
    const product = await this.productExtractor.extract(url);
    return {
      source: url,
      slug,
      capturedAt: new Date().toISOString(),
      product,
      nodeTree,
    };
  }
}

function slugFor(url: string): string {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "").split(".")[0];
  const handle = u.pathname.split("/").filter(Boolean).pop() ?? "page";
  return `${host}-${handle}`;
}
