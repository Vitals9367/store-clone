import type { NodeTree } from "@api/scraper/models/node-tree.model";

export interface ILiquidConverter {
  convert(doc: NodeTree): { liquid: string; css: string; template: string };
}
