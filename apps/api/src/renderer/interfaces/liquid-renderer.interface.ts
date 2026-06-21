import type { NodeTree } from "@api/scraper/models/node-tree.model";
import type { ProductData } from "@api/scraper/models/store-extract.model";

export interface ILiquidRenderer {
  render(doc: NodeTree, product?: ProductData | null): Promise<string>;
}
