export type NodeId = string;

export interface PageDocument {
  version: string;
  source: string;
  slug: string;
  capturedAt: string;
  viewport: { width: number; height: number };
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  /** Concatenated, URL-rewritten stylesheets in document order. */
  cssBundle: string;
  /** @font-face declarations. */
  fonts: FontFace[];
  /** hash -> downloaded asset. */
  assets: Record<string, Asset>;
  /** Interaction tags (carousel/accordion/sticky/marquee). */
  widgets: Widget[];
  product?: ProductData;
  headHtml?: string;
}

export interface ElementOrTextNode {
  id: NodeId;
  kind: "element" | "text";

  tag?: string;
  attributes?: Record<string, string>;
  children?: NodeId[];
  pseudo?: { before?: PseudoStyle; after?: PseudoStyle };
  rawHtml?: string;

  text?: string;

  binding?: Binding;
}

export interface Binding {
  kind: "text" | "src";
  expr: string;
}

export interface PseudoStyle {
  content: string;
  css: Record<string, string>;
}

export interface Asset {
  hash: string;
  originalUrl: string;
  localPath: string;
  kind: "image" | "font" | "svg";
}

export interface FontFace {
  family: string;
  weight: string;
  style: string;
  unicodeRange?: string;
  cssText: string;
}

export type WidgetType = "carousel" | "accordion" | "sticky" | "marquee";

export interface Widget {
  nodeId: NodeId;
  type: WidgetType;
  meta?: Record<string, unknown>;
}

export interface ProductData {
  title: string | null;
  vendor: string | null;
  price: string | null;
  featuredImage: string | null;
  images: string[];
  options: { name: string; values: string[] }[];
}
