import { Injectable } from "@nestjs/common";
import { BrowserSession } from "@api/scrapers/browser/browser.session";
import { assembleCssBundle } from "@api/scrapers/browser/stylesheet.collector";
import { walkDom } from "@api/scrapers/shopify-scraping-service/dom.walker";
import { ColorExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/color.extractor";
import { TypographyExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/typography.extractor";
import { MetaExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/meta.extractor";
import { ProductExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/product.extractor";
import { SectionsExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/sections.extractor";
import { normalizeScriptUrls } from "@api/scrapers/shopify-scraping-service/utils/script-urls.util";
import { slugFor } from "@api/common/utils/slug.util";
import type { PageData } from "@api/scrapers/dto/page-data.dto";
import type { CaptureContext } from "@api/scrapers/capture-context";
import type { NodeTree } from "@api/scrapers/dto/node-tree.dto";

@Injectable()
export class ShopifyScrapingService {
  constructor(
    private readonly browser: BrowserSession,
    private readonly metaExtractor: MetaExtractorService,
    private readonly productExtractor: ProductExtractorService,
    private readonly colorExtractor: ColorExtractorService,
    private readonly typographyExtractor: TypographyExtractorService,
    private readonly sectionsExtractor: SectionsExtractorService,
  ) {}

  async scrapeProductPage(url: string): Promise<PageData> {
    const { browser, page, networkLog } = await this.browser.open(url);

    try {
      const dom = await walkDom(page, url);
      const fontUrls = Array.from(networkLog.fontUrls);
      const imageUrls = Array.from(networkLog.imageUrls);

      const nodeTree: NodeTree = {
        version: "2.0",
        source: url,
        capturedAt: new Date().toISOString(),
        root: dom.root,
        headHtml: dom.headHtml,
        inlineScripts: dom.inlineScripts,
        cssBundle: await assembleCssBundle(dom.inlineCss, dom.crossOriginHrefs),
        scriptUrls: normalizeScriptUrls(dom.headScriptSrcs, networkLog.scriptUrls),
      };

      const ctx: CaptureContext = {
        nodeTree,
        headHtml: dom.headHtml,
        head: dom.head,
        sectionIds: dom.sectionIds,
        fontFamilies: dom.fontFamilies,
        productJsonUrl: networkLog.productJsonUrl,
        fontUrls,
        imageUrls,
      };

      const [meta, product, colors, typography, sections] = await Promise.all([
        this.metaExtractor.extract(ctx),
        this.productExtractor.extract(ctx),
        this.colorExtractor.extract(ctx),
        this.typographyExtractor.extract(ctx),
        this.sectionsExtractor.extract(ctx),
      ]);

      return {
        source: url,
        slug: slugFor(url),
        capturedAt: nodeTree.capturedAt,
        product,
        nodeTree,
        colors,
        typography,
        meta,
        fontUrls,
        imageUrls,
        sections,
      } satisfies PageData;
      
    } finally {
      await browser.close();
    }
  }
}
