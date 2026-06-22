import { Injectable } from "@nestjs/common";
import { join } from "path";
import { ShopifyScrapingService } from "@api/scrapers/shopify-scraping-service/shopify-scraping.service";
import { LiquidRenderer } from "@api/renderers/liquid-page-renderer/liquid.renderer";
import { collectAssetUrls, downloadAssets } from "@api/common/asset-downloader";
import type { PageData } from "@api/scrapers/dto/page-data.dto";

const ASSETS_DIR = join(process.cwd(), "data", "assets");

export interface ExtractionResult {
  extract: PageData;
  previewHtml: string;
  assetMap: Record<string, string>;
}

type ProgressCallback = (percent: number, stage: string) => Promise<void>;

@Injectable()
export class ExtractionPipeline {
  constructor(
    private readonly scraper: ShopifyScrapingService,
    private readonly renderer: LiquidRenderer,
  ) {}

  async run(url: string, onProgress: ProgressCallback = async () => {}): Promise<ExtractionResult> {
    await onProgress(5, "scraping");
    const extract = await this.scraper.scrapeProductPage(url);

    await onProgress(55, "downloading assets");
    const assetUrls = collectAssetUrls(extract);
    const assetMap = await downloadAssets(assetUrls, ASSETS_DIR);

    await onProgress(75, "rendering");
    const previewHtml = await this.renderer.render(extract, assetMap);

    return { extract, previewHtml, assetMap };
  }
}
