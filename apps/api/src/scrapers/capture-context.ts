import type { NodeTree } from "@api/scrapers/dto/node-tree.dto";
import type { CapturedHead } from "@api/scrapers/dto/captured-head.dto";

export interface CaptureContext {
  nodeTree: NodeTree;
  headHtml: string;
  head: CapturedHead;
  sectionIds: string[];
  fontFamilies: string[];
  productJsonUrl: string | null;
  fontUrls: string[];
  imageUrls: string[];
}
