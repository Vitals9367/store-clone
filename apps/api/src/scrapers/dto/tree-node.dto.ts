export interface ElementNode {
  kind: "element";
  tag: string;
  attributes: Record<string, string>;
  children: TreeNode[];
  rawHtml?: string;
}

export interface TextNode {
  kind: "text";
  text: string;
}

export type TreeNode = ElementNode | TextNode;
