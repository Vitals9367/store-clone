import type { TreeNode } from "@api/scrapers/dto/tree-node.dto";

export interface NodeTree {
  version: string;
  source: string;
  capturedAt: string;
  root: TreeNode;
  cssBundle: string;
  headHtml?: string;
  inlineScripts: string[];
  scriptUrls: string[];
}
