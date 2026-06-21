import type { ElementOrTextNode, NodeId } from "@api/cloner/models/PageDocument";

export interface RawCapture {
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  inlineCss: string[];
  crossOriginHrefs: { index: number; href: string }[];
  headHtml: string;
}
