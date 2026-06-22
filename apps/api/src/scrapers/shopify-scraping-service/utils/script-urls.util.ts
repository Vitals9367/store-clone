export function normalizeScriptUrls(headScriptSrcs: string[], networkScriptUrls: Iterable<string>): string[] {
  const fromHead = headScriptSrcs.map(src => (src.startsWith("//") ? `https:${src}` : src));
  return Array.from(new Set([...fromHead, ...networkScriptUrls]));
}
