import { describe, it, expect, vi, beforeEach } from "vitest";
import { ExtractionPipeline } from "@api/store-clones/extraction-pipeline";
import type { PageData } from "@api/scrapers/dto/page-data.dto";

vi.mock("@api/common/asset-downloader", () => ({
  collectAssetUrls: vi.fn(),
  downloadAssets: vi.fn(),
}));

import { collectAssetUrls, downloadAssets } from "@api/common/asset-downloader";

const mockCollectAssetUrls = vi.mocked(collectAssetUrls);
const mockDownloadAssets = vi.mocked(downloadAssets);

const fakeExtract = { source: "https://example.myshopify.com/products/test", slug: "test" } as PageData;
const fakeAssetUrls = ["https://cdn.shopify.com/img.jpg"];
const fakeAssetMap = { "https://cdn.shopify.com/img.jpg": "img-abc123.jpg" };
const fakePreviewHtml = "<html><body>preview</body></html>";

function makeMocks() {
  const mockScraper = { scrapeProductPage: vi.fn().mockResolvedValue(fakeExtract) };
  const mockRenderer = { render: vi.fn().mockResolvedValue(fakePreviewHtml) };
  return { mockScraper, mockRenderer };
}

describe("ExtractionPipeline", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCollectAssetUrls.mockReturnValue(fakeAssetUrls);
    mockDownloadAssets.mockResolvedValue(fakeAssetMap);
  });

  it("calls scraper with the provided URL", async () => {
    const { mockScraper, mockRenderer } = makeMocks();
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);

    await pipeline.run("https://example.myshopify.com/products/test");

    expect(mockScraper.scrapeProductPage).toHaveBeenCalledWith(
      "https://example.myshopify.com/products/test"
    );
  });

  it("calls collectAssetUrls with the scraper result", async () => {
    const { mockScraper, mockRenderer } = makeMocks();
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);

    await pipeline.run("https://example.myshopify.com/products/test");

    expect(mockCollectAssetUrls).toHaveBeenCalledWith(fakeExtract);
  });

  it("calls downloadAssets with the collected URLs", async () => {
    const { mockScraper, mockRenderer } = makeMocks();
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);

    await pipeline.run("https://example.myshopify.com/products/test");

    expect(mockDownloadAssets).toHaveBeenCalledWith(fakeAssetUrls, expect.stringContaining("assets"));
  });

  it("calls renderer.render with extract and assetMap", async () => {
    const { mockScraper, mockRenderer } = makeMocks();
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);

    await pipeline.run("https://example.myshopify.com/products/test");

    expect(mockRenderer.render).toHaveBeenCalledWith(fakeExtract, fakeAssetMap);
  });

  it("returns { extract, previewHtml, assetMap }", async () => {
    const { mockScraper, mockRenderer } = makeMocks();
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);

    const result = await pipeline.run("https://example.myshopify.com/products/test");

    expect(result).toEqual({
      extract: fakeExtract,
      previewHtml: fakePreviewHtml,
      assetMap: fakeAssetMap,
    });
  });

  it("invokes onProgress callbacks in order", async () => {
    const { mockScraper, mockRenderer } = makeMocks();
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);
    const calls: [number, string][] = [];
    const onProgress = vi.fn().mockImplementation(async (percent: number, stage: string) => {
      calls.push([percent, stage]);
    });

    await pipeline.run("https://example.myshopify.com/products/test", onProgress);

    expect(calls).toEqual([
      [5, "scraping"],
      [55, "downloading assets"],
      [75, "rendering"],
    ]);
  });

  it("propagates errors thrown by the scraper", async () => {
    const { mockRenderer } = makeMocks();
    const scrapeError = new Error("Scrape failed");
    const mockScraper = { scrapeProductPage: vi.fn().mockRejectedValue(scrapeError) };
    const pipeline = new ExtractionPipeline(mockScraper as any, mockRenderer as any);

    await expect(pipeline.run("https://example.myshopify.com/products/test")).rejects.toThrow(
      "Scrape failed"
    );
  });
});
