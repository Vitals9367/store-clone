import type { NodeTree } from "@api/scraper/models/node-tree.model";
import type { StoreExtract } from "@api/scraper/models/store-extract.model";

export interface IExtraction {
  extract(url: string, nodeTree: NodeTree, headHtml?: string): Promise<StoreExtract>;
}
