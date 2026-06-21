import type { NodeTree } from "./node-tree.model";
import type { ProductData } from "./PageDocument";

export interface StoreExtract {
  source: string;
  slug: string;
  capturedAt: string;
  product: ProductData | null;
  nodeTree: NodeTree;
}
