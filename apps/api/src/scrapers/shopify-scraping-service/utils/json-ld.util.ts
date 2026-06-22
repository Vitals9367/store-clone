export function parseJsonLd<T = unknown>(rawBlocks: string[]): T[] {
  const parsed: T[] = [];
  for (const raw of rawBlocks) {
    try {
      parsed.push(JSON.parse(raw) as T);
    } catch {
      continue;
    }
  }
  return parsed;
}
