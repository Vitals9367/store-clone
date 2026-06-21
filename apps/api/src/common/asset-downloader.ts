import { mkdir, writeFile } from "fs/promises";
import { join, basename } from "path";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface DownloadedAsset {
  originalUrl: string;
  filename: string;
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
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);

  const buf = Buffer.from(await res.arrayBuffer());
  const filename = safeFilename(url);
  await writeFile(join(dir, filename), buf);
  return { originalUrl: url, filename };
}

function safeFilename(url: string): string {
  try {
    const u = new URL(url);
    const name = basename(u.pathname).split("?")[0]!;
    return name || "asset";
  } catch {
    return "asset";
  }
}
