export type NodeId = string;

export interface NodeTree {
  version: string;
  source: string;
  slug: string;
  capturedAt: string;
  viewport: { width: number; height: number };
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  /** Concatenated, URL-rewritten stylesheets in document order. */
  cssBundle: string;
  headHtml?: string;
}

export interface ElementOrTextNode {
  id: NodeId;
  kind: "element" | "text";

  tag?: string;
  attributes?: Record<string, string>;
  children?: NodeId[];
  rawHtml?: string;

  text?: string;
}
