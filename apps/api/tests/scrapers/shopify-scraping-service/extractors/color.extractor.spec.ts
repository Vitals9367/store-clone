import { describe, it, expect } from "vitest";
import { ColorExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/color.extractor";
import { makeCaptureContext, makeNodeTree } from "@tests/helpers/capture-context";

const ctxWithCss = (cssBundle: string) =>
  makeCaptureContext({ nodeTree: makeNodeTree({ cssBundle }) });

describe("ColorExtractorService", () => {
  const service = new ColorExtractorService();

  it("returns empty array when cssBundle has no :root vars", async () => {
    expect(await service.extract(ctxWithCss("body { color: red; }"))).toEqual([]);
  });

  it("extracts a color token from a :root RGB CSS variable", async () => {
    const result = await service.extract(ctxWithCss(`:root { --color-primary: 255, 0, 128; }`));

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ hex: "#ff0080", name: "--color-primary", role: "color_primary" });
  });

  it("skips variables whose values are not valid RGB triples", async () => {
    const result = await service.extract(ctxWithCss(`:root { --font-size: 16px; --color-accent: 0, 255, 0; }`));

    expect(result).toHaveLength(1);
    expect(result[0]!.name).toBe("--color-accent");
  });

  it("deduplicates tokens with the same hex and role", async () => {
    const result = await service.extract(ctxWithCss(`:root { --color-a: 255, 0, 0; } :root { --color-a: 255, 0, 0; }`));
    expect(result.length).toBeLessThanOrEqual(1);
  });

  it("strips --root- prefix from variable names", async () => {
    const result = await service.extract(ctxWithCss(`:root { --root-color-bg: 10, 20, 30; }`));

    expect(result).toHaveLength(1);
    expect(result[0]!.name).toBe("--color-bg");
  });
});
