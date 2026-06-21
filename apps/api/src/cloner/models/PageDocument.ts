/**
 * The JS intermediate model — stage 2 of the pipeline:
 *   DOM tree  ->  PageDocument (this)  ->  Liquid section / preview HTML
 *
 * A flat, id-keyed node tree (Webflow-style) plus the page's PRESERVED
 * stylesheets, fonts, assets, detected product data, and Liquid bindings.
 */

export type NodeId = string;

export interface PageDocument {
  version: string;
  source: string;            // original URL
  slug: string;              // filesystem-safe id derived from URL
  capturedAt: string;        // ISO timestamp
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
  /** Shopify product data, fetched during capture and used for Liquid bindings. */
  product?: ProductData;
  /** Raw `<head>` outerHTML, captured for metadata extraction (title/OG/canonical/JSON-LD). */
  headHtml?: string;
}

export interface ElementOrTextNode {
  id: NodeId;
  kind: "element" | "text";

  // element-only
  tag?: string;
  /** Raw HTML attributes: class, id, src, srcset, sizes, style, data-*, aria-*, media attrs. */
  attributes?: Record<string, string>;
  children?: NodeId[];
  /** Captured ::before / ::after pseudo-elements. */
  pseudo?: { before?: PseudoStyle; after?: PseudoStyle };
  /** Verbatim outerHTML for nodes captured whole (inline <svg>). */
  rawHtml?: string;

  // text-only
  text?: string;

  /**
   * Liquid binding set by ProductBinder. The LiquidConverter emits the Liquid
   * expression here instead of static content; the HtmlRenderer ignores it.
   */
  binding?: Binding;
}

export interface Binding {
  kind: "text" | "src";
  /** Liquid expression, e.g. "product.title" or "product.featured_image | image_url". */
  expr: string;
}

export interface PseudoStyle {
  content: string;
  css: Record<string, string>;
}

export interface Asset {
  hash: string;
  originalUrl: string;
  localPath: string;          // relative to the rendered preview HTML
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
  /** Price in the store's minor units rendered form, e.g. "26.00". */
  price: string | null;
  featuredImage: string | null;   // original URL
  images: string[];               // original URLs
  options: { name: string; values: string[] }[];
}

/** Shape returned from the in-browser DOM walk, before server-side enrichment. */
export interface RawCapture {
  root: NodeId;
  nodes: Record<NodeId, ElementOrTextNode>;
  /** CSS text of same-origin/inline sheets, in document order. */
  inlineCss: string[];
  /** Cross-origin stylesheet hrefs to refetch server-side, positioned by index. */
  crossOriginHrefs: { index: number; href: string }[];
  /** Raw `<head>` outerHTML, for metadata extraction. */
  headHtml: string;
}
