import { describe, it, expect } from "vitest";
import { TypographyExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/typography.extractor";
import { makeCaptureContext, makeNodeTree } from "@tests/helpers/capture-context";

const ctxWith = (cssBundle: string, fontFamilies: string[] = []) =>
  makeCaptureContext({ nodeTree: makeNodeTree({ cssBundle }), fontFamilies });

describe("TypographyExtractorService", () => {
  const service = new TypographyExtractorService();

  it("returns null families when cssBundle is empty", async () => {
    const result = await service.extract(ctxWith(""));
    expect(result.headingFamily).toBeNull();
    expect(result.bodyFamily).toBeNull();
    expect(result.baseSize).toBeNull();
    expect(result.headingStack).toEqual([]);
    expect(result.bodyStack).toEqual([]);
  });

  it("extracts heading and body font families from :root CSS vars", async () => {
    const css = `:root {
      --heading-font-family: "Playfair Display", serif;
      --text-font-family: "Inter", sans-serif;
    }`;
    const result = await service.extract(ctxWith(css));

    expect(result.headingFamily).toBe("Playfair Display");
    expect(result.bodyFamily).toBe("Inter");
    expect(result.headingStack).toEqual(["Playfair Display", "serif"]);
    expect(result.bodyStack).toEqual(["Inter", "sans-serif"]);
  });

  it("extracts base font size", async () => {
    const result = await service.extract(ctxWith(`:root { --base-font-size: 16px; }`));
    expect(result.baseSize).toBe("16px");
  });

  it("passes through captured web font families", async () => {
    const result = await service.extract(ctxWith(":root {}", ["CustomFont", "Inter"]));
    expect(result.webFontRefs).toEqual(["CustomFont", "Inter"]);
  });

  it("collects font weights from :root CSS vars", async () => {
    const css = `:root { --heading-font-weight: 700; --text-font-weight: 400; }`;
    const result = await service.extract(ctxWith(css));
    expect(result.weights).toContain("700");
    expect(result.weights).toContain("400");
  });
});
