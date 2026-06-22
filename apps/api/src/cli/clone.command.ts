import { Command, CommandRunner, Option } from "nest-commander";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

import { ShopifyScrapingService } from "@api/scrapers/shopify-scraping-service/shopify-scraping.service";
import { collectAssetUrls, downloadAssets } from "@api/common/asset-downloader";

interface CloneOptions {
  outDir?: string;
}

@Command({
  name: "clone",
  arguments: "<url>",
  description: "Scrape a Shopify product URL, download all assets, and write an extract folder",
})
export class CloneCommand extends CommandRunner {
  constructor(private readonly scraper: ShopifyScrapingService) {
    super();
  }

  @Option({
    flags: "-o, --out-dir <outDir>",
    description: "Output directory (default: output/<slug>)",
  })
  parseOutDir(val: string): string {
    return val;
  }

  async run([url]: string[], options: CloneOptions): Promise<void> {
    process.stderr.write(`Scraping ${url} ...\n`);
    const extract = await this.scraper.scrapeProductPage(url);

    const outDir = options.outDir ?? join("output", extract.slug);
    const assetUrls = collectAssetUrls(extract);

    process.stderr.write(`Downloading ${assetUrls.length} assets ...\n`);
    const assets = await downloadAssets(assetUrls, join(outDir, "assets"));
    process.stderr.write(`Downloaded ${Object.keys(assets).length}/${assetUrls.length}\n`);

    await mkdir(outDir, { recursive: true });
    await writeFile(
      join(outDir, "extract.json"),
      JSON.stringify({ ...extract, _assets: assets }, null, 2)
    );

    process.stderr.write(`Done -> ${outDir}\n`);
  }
}
