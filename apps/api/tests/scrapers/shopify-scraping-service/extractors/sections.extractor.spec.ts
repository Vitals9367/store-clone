import { describe, it, expect } from "vitest";
import { SectionsExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/sections.extractor";
import { makeCaptureContext } from "@tests/helpers/capture-context";

const ctxWith = (sectionIds: string[]) => makeCaptureContext({ sectionIds });

describe("SectionsExtractorService", () => {
  const service = new SectionsExtractorService();

  it("returns empty array when no section ids were captured", async () => {
    expect(await service.extract(ctxWith([]))).toEqual([]);
  });

  it("maps a shopify-section- id to a section", async () => {
    const result = await service.extract(ctxWith(["shopify-section-header"]));

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "shopify-section-header", handle: "header", kind: "header" });
  });

  it("maps multiple section ids in order", async () => {
    const result = await service.extract(ctxWith([
      "shopify-section-header",
      "shopify-section-footer",
      "shopify-section-sections--abc__hero",
    ]));

    expect(result).toHaveLength(3);
    expect(result.map(section => section.kind)).toEqual(["header", "footer", "content"]);
  });

  it("extracts handle from Shopify double-underscore section id", async () => {
    const result = await service.extract(ctxWith(["shopify-section-template--xxx__faq_Udk3h6"]));

    expect(result[0]!.handle).toBe("faq");
    expect(result[0]!.kind).toBe("content");
  });

  it("classifies system sections", async () => {
    const result = await service.extract(ctxWith(["shopify-section-mini-cart"]));

    expect(result).toHaveLength(1);
    expect(result[0]!.kind).toBe("system");
  });
});
