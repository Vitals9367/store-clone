import type { NodeTree } from "@api/scraper/dto/node-tree.dto";

/** Shopify product data fetched from the product.json endpoint. */
export interface ProductData {
  title: string | null;
  vendor: string | null;
  price: string | null;
  featuredImage: string | null;
  images: string[];
  options: { name: string; values: string[] }[];
}

export interface StoreExtract {
  source: string;
  slug: string;
  capturedAt: string;
  product: ProductData | null;
  nodeTree: NodeTree;
  colors: ColorToken[];
  typography: Typography;
  meta: PageMeta;
  fontUrls: string[];
  imageUrls: string[];
}

/**
 * A single colour from the store's theme palette, extracted from CSS custom properties.
 * `root_*` duplicates are collapsed — identical hex+role pairs appear only once.
 */
export interface ColorToken {
  /** Normalised hex string, e.g. "#6969bc". */
  hex: string;
  /**
   * Inferred semantic role derived from the variable name.
   * E.g. `--heading-color` → "heading", `--primary-button-background` → "primary_button_background".
   */
  role: string;
  /** The canonical CSS variable name (after stripping `root-` prefix). */
  name: string;
}

/** Theme typography configuration extracted from CSS custom properties and @font-face declarations. */
export interface Typography {
  /** Primary heading font family (e.g. "Poppins"). */
  headingFamily: string | null;
  /** Primary body/text font family. */
  bodyFamily: string | null;
  /** Base font size (e.g. "16px"). */
  baseSize: string | null;
  /** Full heading font stack as an array (e.g. ["Poppins", "sans-serif"]). */
  headingStack: string[];
  /** Full body font stack as an array. */
  bodyStack: string[];
  /** Unique font family names referenced in @font-face declarations. */
  webFontRefs: string[];
  /** Distinct CSS font-weight values used (heading, body, bold). */
  weights: string[];
}

/** Page metadata extracted from the raw `<head>` HTML. */
export interface PageMeta {
  title: string | null;
  description: string | null;
  /** Open Graph tags keyed by property (e.g. `"og:title"`, `"og:image"`). */
  og: Record<string, string>;
  /** Twitter Card tags keyed by name (e.g. `"twitter:card"`, `"twitter:title"`). */
  twitter: Record<string, string>;
  canonical: string | null;
  favicon: string | null;
  /** Parsed JSON-LD blocks (may be empty). */
  jsonLd: unknown[];
}
