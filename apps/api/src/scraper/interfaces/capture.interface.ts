import type { NodeTree } from "@api/scraper/models/node-tree.model";

export interface ICapture {
  capture(url: string): Promise<NodeTree>;
}
