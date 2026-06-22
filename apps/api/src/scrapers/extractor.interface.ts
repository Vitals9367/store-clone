import type { CaptureContext } from "@api/scrapers/capture-context";

export interface Extractor<T> {
  extract(ctx: CaptureContext): Promise<T>;
}

export async function runExtractors<T>(
  extractors: Extractor<T>[],
  ctx: CaptureContext,
): Promise<T[]> {
  return Promise.all(extractors.map((extractor) => extractor.extract(ctx)));
}
