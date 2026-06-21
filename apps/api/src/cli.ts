import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Module } from "@nestjs/common";
import { mkdir, writeFile, readFile } from "fs/promises";
import { join } from "path";
import { ScraperModule } from "@api/scraper/scraper.module";
import { RendererModule } from "@api/renderer/renderer.module";
import { ScraperService } from "@api/scraper/scraper.service";
import { LiquidRenderer } from "@api/renderer/liquid.renderer";
import { LiquidConverter } from "@api/renderer/liquid.converter";
import { downloadAssets, type DownloadedAsset } from "@api/common/asset-downloader";
import type { StoreExtract } from "@api/scraper/dto/store-extract.dto";

@Module({ imports: [ScraperModule, RendererModule] })
class CliModule {}

const USAGE = `
Usage:
  cli clone <url> [out-dir]   Scrape URL, download assets, write folder (default: output/<slug>)
  cli render <folder>          Read folder, produce preview.html + section files
`.trim();

async function main() {
  const [cmd, arg, outArg] = process.argv.slice(2);

  if (!cmd || !arg) {
    console.error(USAGE);
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(CliModule, { logger: ["error", "warn"] });

  try {
    if (cmd === "clone") {
      const scraper = app.get(ScraperService);

      process.stderr.write(`Scraping ${arg} ...\n`);
      const extract = await scraper.scrape(arg);

      const outDir = outArg ?? join("output", extract.slug);
      const assetsDir = join(outDir, "assets");

      process.stderr.write(`Downloading assets to ${assetsDir} ...\n`);
      const allUrls = [...extract.fontUrls, ...extract.imageUrls];
      const downloaded = await downloadAssets(allUrls, assetsDir);

      process.stderr.write(`Downloaded ${downloaded.length}/${allUrls.length} assets\n`);

      // Store URL→filename map in extract so render can rewrite
      const serialisable = { ...extract, _assets: buildAssetMap(downloaded) };

      await mkdir(outDir, { recursive: true });
      await writeFile(join(outDir, "extract.json"), JSON.stringify(serialisable, null, 2));

      process.stderr.write(`Done → ${outDir}\n`);

    } else if (cmd === "render") {
      const folder = arg;
      const raw = await readFile(join(folder, "extract.json"), "utf8");
      const data = JSON.parse(raw) as StoreExtract & { _assets?: Record<string, string> };
      const assetMap: Record<string, string> = data._assets ?? {};

      // Rewrite remote URLs in cssBundle to local ./assets/<file>
      let css = data.nodeTree.cssBundle;
      for (const [url, filename] of Object.entries(assetMap)) {
        css = css.replaceAll(url, `./assets/${filename}`);
      }
      const nodeTree = { ...data.nodeTree, cssBundle: css };

      const converter = app.get(LiquidConverter);
      const renderer = app.get(LiquidRenderer);

      const { liquid, css: sectionCss, template } = converter.convert(nodeTree);

      // Rewrite asset URLs in section CSS too
      let localSectionCss = sectionCss;
      for (const [url, filename] of Object.entries(assetMap)) {
        localSectionCss = localSectionCss.replaceAll(url, `./assets/${filename}`);
      }

      const html = await renderer.render(nodeTree, data.product);
      const htmlWithLocalAssets = rewriteHtml(html, assetMap);

      await writeFile(join(folder, "preview.html"), htmlWithLocalAssets);
      await writeFile(join(folder, "section.liquid"), liquid);
      await writeFile(join(folder, "section.css"), localSectionCss);
      await writeFile(join(folder, "template.json"), template);

      process.stderr.write(`Rendered → ${folder}/preview.html\n`);

    } else {
      console.error(`Unknown command: ${cmd}\n\n${USAGE}`);
      process.exit(1);
    }
  } finally {
    await app.close();
  }
}

function buildAssetMap(assets: DownloadedAsset[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const { originalUrl, filename } of assets) {
    map[originalUrl] = filename;
  }
  return map;
}

function rewriteHtml(html: string, assetMap: Record<string, string>): string {
  let out = html;
  for (const [url, filename] of Object.entries(assetMap)) {
    out = out.replaceAll(url, `./assets/${filename}`);
  }
  return out;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
