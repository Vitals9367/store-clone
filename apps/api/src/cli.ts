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
import { downloadAssets, assetFilename, type DownloadedAsset } from "@api/common/asset-downloader";
import type { StoreExtract } from "@api/scraper/dto/store-extract.dto";

@Module({ imports: [ScraperModule, RendererModule] })
class CliModule {}

const USAGE = `
Usage:
  cli clone <url> [out-dir]   Scrape URL, download all assets + JS, write folder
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

      const allUrls = [
        ...extract.fontUrls,
        ...extract.imageUrls,
        ...extract.nodeTree.scriptUrls,
      ];

      process.stderr.write(`Downloading ${allUrls.length} assets (fonts + images + JS) ...\n`);
      const downloaded = await downloadAssets(allUrls, assetsDir);
      process.stderr.write(`Downloaded ${downloaded.length}/${allUrls.length}\n`);

      const serialisable = { ...extract, _assets: buildAssetMap(downloaded) };

      await mkdir(outDir, { recursive: true });
      await writeFile(join(outDir, "extract.json"), JSON.stringify(serialisable, null, 2));
      process.stderr.write(`Done → ${outDir}\n`);

    } else if (cmd === "render") {
      const folder = arg;
      const raw = await readFile(join(folder, "extract.json"), "utf8");
      const data = JSON.parse(raw) as StoreExtract & { _assets?: Record<string, string> };
      const assetMap: Record<string, string> = data._assets ?? {};

      // Rewrite CSS bundle URLs to local assets
      const css = rewriteText(data.nodeTree.cssBundle, assetMap);
      const nodeTree = { ...data.nodeTree, cssBundle: css };

      const converter = app.get(LiquidConverter);
      const renderer = app.get(LiquidRenderer);

      const { liquid, css: sectionCss, template } = converter.convert(nodeTree);

      const html = await renderer.render(nodeTree, data.product);

      // Rewrite all URLs in HTML (src, srcset, href, script src)
      const htmlLocal = rewriteHtml(html, assetMap);
      const sectionCssLocal = rewriteText(sectionCss, assetMap);

      await writeFile(join(folder, "preview.html"), htmlLocal);
      await writeFile(join(folder, "section.liquid"), liquid);
      await writeFile(join(folder, "section.css"), sectionCssLocal);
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

// Rewrite plain URL occurrences in any text (CSS, HTML)
function rewriteText(text: string, assetMap: Record<string, string>): string {
  let out = text;
  for (const [url, filename] of Object.entries(assetMap)) {
    out = out.replaceAll(url, `./assets/${filename}`);
  }
  return out;
}

// Rewrite HTML — also handles srcset (comma-separated url+descriptor pairs)
function rewriteHtml(html: string, assetMap: Record<string, string>): string {
  // First rewrite srcset attributes specially
  let out = html.replace(/srcset="([^"]+)"/g, (_, srcset: string) => {
    const rewritten = srcset
      .split(",")
      .map((part) => {
        const trimmed = part.trim();
        const spaceIdx = trimmed.lastIndexOf(" ");
        const [urlPart, descriptor] =
          spaceIdx > 0
            ? [trimmed.slice(0, spaceIdx), trimmed.slice(spaceIdx)]
            : [trimmed, ""];
        const local = assetMap[urlPart];
        return local ? `./assets/${local}${descriptor}` : part;
      })
      .join(", ");
    return `srcset="${rewritten}"`;
  });

  // Then plain URL replacement for src, href, script src, CSS url()
  out = rewriteText(out, assetMap);
  return out;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
