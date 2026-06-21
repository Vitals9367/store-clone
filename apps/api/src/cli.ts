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

      const metaImageUrls = collectMetaImages(extract);

      const allUrls = unique([
        ...extract.fontUrls,
        ...extract.imageUrls,
        ...extract.nodeTree.scriptUrls,
        ...metaImageUrls,
      ]);

      process.stderr.write(`Downloading ${allUrls.length} assets (fonts + images + JS + meta) ...\n`);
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
      const normMap = buildNormalizedMap(assetMap);

      const css = rewriteText(data.nodeTree.cssBundle, normMap);
      const nodeTree = { ...data.nodeTree, cssBundle: css };

      const converter = app.get(LiquidConverter);
      const renderer = app.get(LiquidRenderer);

      const { liquid, css: sectionCss, template } = converter.convert(nodeTree);
      const html = await renderer.render(nodeTree, data.product);

      const htmlLocal = rewriteHtml(html, normMap);
      const sectionCssLocal = rewriteText(sectionCss, normMap);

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

// ─── URL helpers ─────────────────────────────────────────────────────────────

// Expand protocol-relative and normalize Shopify dimension params (width/height/crop).
// Two URLs that differ only in those params resolve to the same asset.
function normalizeUrl(raw: string): string {
  const withProto = raw.startsWith("//") ? "https:" + raw : raw;
  try {
    const u = new URL(withProto);
    u.searchParams.delete("width");
    u.searchParams.delete("height");
    u.searchParams.delete("crop");
    return u.toString();
  } catch {
    return withProto;
  }
}

// Build a normalized-URL → filename lookup (used during render rewriting).
// Keys are normalized so they match HTML src attributes regardless of width param.
function buildNormalizedMap(assetMap: Record<string, string>): Map<string, string> {
  const m = new Map<string, string>();
  for (const [url, filename] of Object.entries(assetMap)) {
    m.set(normalizeUrl(url), filename);
  }
  return m;
}

function lookupAsset(url: string, normMap: Map<string, string>): string | undefined {
  return normMap.get(normalizeUrl(url));
}

// ─── Text / HTML rewriting ───────────────────────────────────────────────────

function rewriteText(text: string, normMap: Map<string, string>): string {
  let out = text;
  for (const [normUrl, filename] of normMap) {
    // Replace both https:// and protocol-relative // variants
    out = out.replaceAll(normUrl, `./assets/${filename}`);
    const protoRelative = normUrl.replace(/^https?:\/\//, "//");
    out = out.replaceAll(protoRelative, `./assets/${filename}`);
  }
  return out;
}

function rewriteHtml(html: string, normMap: Map<string, string>): string {
  // Expand protocol-relative URLs to https:// so attribute-level rewriting works
  let out = html
    .replace(/(src|href|srcset)="\/\/([^"]+)"/g, '$1="https://$2"');

  // Rewrite srcset (comma-separated "url descriptor" pairs)
  out = out.replace(/srcset="([^"]+)"/g, (_, srcset: string) => {
    const rewritten = srcset
      .split(",")
      .map((part) => {
        const trimmed = part.trim();
        const spaceIdx = trimmed.lastIndexOf(" ");
        const [urlPart, descriptor] =
          spaceIdx > 0
            ? [trimmed.slice(0, spaceIdx), trimmed.slice(spaceIdx)]
            : [trimmed, ""];
        const filename = lookupAsset(urlPart, normMap);
        return filename ? `./assets/${filename}${descriptor}` : part;
      })
      .join(", ");
    return `srcset="${rewritten}"`;
  });

  // Rewrite src / href / url() using normalized lookup
  out = out.replace(/(src|href)="(https?:\/\/[^"]+)"/g, (match, attr, url) => {
    const filename = lookupAsset(url, normMap);
    return filename ? `${attr}="./assets/${filename}"` : match;
  });

  // Remaining occurrences (CSS url(), data attrs, etc.)
  out = rewriteText(out, normMap);
  return out;
}

// ─── Misc helpers ─────────────────────────────────────────────────────────────

function collectMetaImages(extract: StoreExtract): string[] {
  const urls: string[] = [];
  const add = (u: string | null | undefined) => {
    if (!u) return;
    const normalized = u.startsWith("//") ? "https:" + u : u;
    // Strip HTML entities
    urls.push(normalized.replace(/&amp;/g, "&"));
  };

  add(extract.meta.favicon);
  add(extract.meta.og["og:image"]);
  add(extract.meta.twitter["twitter:image"]);
  add(extract.meta.twitter["twitter:image:src"]);
  return urls;
}

function buildAssetMap(assets: DownloadedAsset[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const { originalUrl, filename } of assets) {
    map[originalUrl] = filename;
  }
  return map;
}

function unique(urls: string[]): string[] {
  return [...new Set(urls)];
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
