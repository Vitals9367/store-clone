import type { NodeTree } from "@api/scrapers/dto/node-tree.dto";
import type { ProductData } from "@api/scrapers/dto/product-data.dto";
import type { ColorToken } from "@api/scrapers/dto/color-token.dto";
import type { Typography } from "@api/scrapers/dto/typography.dto";
import type { PageMeta } from "@api/scrapers/dto/page-meta.dto";
import type { PageSection } from "@api/scrapers/dto/page-section.dto";

export interface PageData {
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
  sections: PageSection[];
}
