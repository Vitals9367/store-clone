import type { NodeTree } from "@api/scraper/dto/node-tree.dto";

export interface ILiquidConverter {
  convert(doc: NodeTree): { liquid: string; css: string; template: string };
}
