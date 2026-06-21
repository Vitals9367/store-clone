import { mkdir, writeFile } from "fs/promises";
import { join, extname, basename } from "path";
import { createHash } from "crypto";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface DownloadedAsset {
  originalUrl: string;
  filename: string;
}

export function assetFilename(url: string): string {
  const hash = createHash("md5").update(url).digest("hex").slice(0, 8);
  try {
    const u = new URL(url);
    const ext = extname(u.pathname) || "";
    const base = basename(u.pathname, ext).slice(0, 30) || "asset";
    return `${base}-${hash}${ext}`;
  } catch {
    return `asset-${hash}`;
  }
}

export async function downloadAssets(
  urls: string[],
  assetsDir: string,
): Promise<DownloadedAsset[]> {
  await mkdir(assetsDir, { recursive: true });

  const results = await Promise.allSettled(
    urls.map((url) => downloadOne(url, assetsDir)),
  );

  return results
    .filter((r): r is PromiseFulfilledResult<DownloadedAsset> => r.status === "fulfilled")
    .map((r) => r.value);
}

async function downloadOne(url: string, dir: string): Promise<DownloadedAsset> {
  const filename = assetFilename(url);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await writeFile(join(dir, filename), Buffer.from(await res.arrayBuffer()));
  return { originalUrl: url, filename };
}
