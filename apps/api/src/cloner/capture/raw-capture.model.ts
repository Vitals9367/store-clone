import type { ElementOrTextNode, NodeId } from "@api/cloner/models/node-tree.model";

export interface RawCapture {
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  inlineCss: string[];
  crossOriginHrefs: { index: number; href: string }[];
  headHtml: string;
}
