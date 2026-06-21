export interface TreeNode {
  id: string;
  kind: "element" | "text";
  tag?: string;
  attributes?: Record<string, string>;
  children?: TreeNode[];
  rawHtml?: string;
  text?: string;
}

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

// Flat intermediate types used only during in-browser capture (DomCapture)
export type NodeId = string;

export interface ElementOrTextNode {
  id: NodeId;
  kind: "element" | "text";
  tag?: string;
  attributes?: Record<string, string>;
  children?: NodeId[];
  rawHtml?: string;
  text?: string;
}
