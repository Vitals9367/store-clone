export function rewriteAssetUrls(html: string, assetMap: Record<string, string>): string {
  let result = html;
  for (const [original, filename] of Object.entries(assetMap)) {
    result = result.replaceAll(original, `/assets/${filename}`);
  }
  return result;
}
