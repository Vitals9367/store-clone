import type { ElementOrTextNode, NodeId } from "@api/scraper/models/node-tree.model";

export interface DomCapture {
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  inlineCss: string[];
  crossOriginHrefs: { index: number; href: string }[];
  headHtml: string;
}
