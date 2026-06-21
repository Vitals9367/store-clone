import type { ElementOrTextNode, NodeId } from "@api/scraper/dto/node-tree.dto";

export interface DomCapture {
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  inlineCss: string[];
  crossOriginHrefs: { index: number; href: string }[];
  headHtml: string;
  inlineScripts: string[];
}
