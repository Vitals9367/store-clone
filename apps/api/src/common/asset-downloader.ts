import { createHash } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import { basename, extname, join } from "path";

import { deduped, normalizeShopifyUrl } from "@api/common/url-utils";
import { httpClient } from "@api/common/http.client";
import type { PageData } from "@api/scrapers/dto/page-data.dto";

const ABSOLUTE_URL_REGEX = /^https?:\/\//i;

/** Every external URL referenced by an extract that we want to pull down locally. */
export function collectAssetUrls(extract: PageData): string[] {
  const metaImages = [
    extract.meta.favicon,
    extract.meta.og["og:image"],
    extract.meta.twitter["twitter:image"],
    extract.meta.twitter["twitter:image:src"],
  ]
    .filter((url): url is string => !!url)
    .map(url => normalizeShopifyUrl(url.replace(/&amp;/g, "&")));

  return deduped([
    ...extract.fontUrls,
    ...extract.imageUrls.map(normalizeShopifyUrl),
    ...extract.nodeTree.scriptUrls,
    ...metaImages,
  ]).filter(url => ABSOLUTE_URL_REGEX.test(url));
}

/** Downloads each URL into `assetsDir` and returns a map of original URL -> local filename. */
export async function downloadAssets(
  urls: string[],
  assetsDir: string
): Promise<Record<string, string>> {
  await mkdir(assetsDir, { recursive: true });

  const results = await Promise.allSettled(urls.map(url => downloadOne(url, assetsDir)));

  const downloaded = new Map<string, string>();
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      downloaded.set(result.value.url, result.value.filename);
    } else {
      console.warn(`[asset-downloader] failed to download ${urls[index]}: ${result.reason}`);
    }
  });
  return Object.fromEntries(downloaded);
}

function assetFilename(url: string): string {
  const hash = createHash("md5").update(url).digest("hex").slice(0, 8);
  try {
    const { pathname } = new URL(url);
    const ext = extname(pathname);
    const base = basename(pathname, ext).slice(0, 30) || "asset";
    return `${base}-${hash}${ext}`;
  } catch {
    return `asset-${hash}`;
  }
}

async function downloadOne(url: string, dir: string): Promise<{ url: string; filename: string }> {
  const filename = assetFilename(url);
  const { data } = await httpClient.get<ArrayBuffer>(url, { responseType: "arraybuffer" });

  await writeFile(join(dir, filename), Buffer.from(data));
  return { url, filename };
}
