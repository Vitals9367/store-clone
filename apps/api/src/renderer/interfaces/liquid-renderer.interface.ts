import type { NodeTree } from "@api/scraper/dto/node-tree.dto";
import type { ProductData } from "@api/scraper/dto/store-extract.dto";

export interface ILiquidRenderer {
  render(doc: NodeTree, product?: ProductData | null): Promise<string>;
}
