import { describe, it, expect } from "vitest";
import { extractTypography } from "@api/scraper/extractors/typography.extractor";
import type { NodeTree } from "@api/scraper/models/node-tree.model";

const makeTree = (css: string): NodeTree => ({
  version: "2.0",
  source: "",
  slug: "",
  capturedAt: "",
  viewport: { width: 1440, height: 900 },
  root: "n0",
  nodes: {},
  cssBundle: css,
});

const CSS = `
:root {
  --heading-font-family: "Playfair Display", serif;
  --text-font-family: Inter, sans-serif;
  --base-font-size: 16px;
  --heading-font-weight: 600;
  --text-font-weight: 400;
}
@font-face { font-family: "Playfair Display"; font-weight: 600; src: url(a.woff2); }
@font-face { font-family: 'Inter'; font-weight: 400; src: url(b.woff2); }
@font-face { font-family: "Inter"; font-weight: 700; src: url(c.woff2); }
`;

describe("extractTypography", () => {
  it("reads heading and body families from :root vars", () => {
    const typo = extractTypography(makeTree(CSS));
    expect(typo.headingFamily).toBe("Playfair Display");
    expect(typo.bodyFamily).toBe("Inter");
    expect(typo.baseSize).toBe("16px");
  });

  it("builds font stacks", () => {
    const typo = extractTypography(makeTree(CSS));
    expect(typo.headingStack).toEqual(["Playfair Display", "serif"]);
    expect(typo.bodyStack).toEqual(["Inter", "sans-serif"]);
  });

  it("derives unique webFontRefs from @font-face blocks", () => {
    const typo = extractTypography(makeTree(CSS));
    expect(typo.webFontRefs).toEqual(["Playfair Display", "Inter"]);
  });

  it("collects distinct weights", () => {
    const typo = extractTypography(makeTree(CSS));
    expect(typo.weights).toContain("600");
    expect(typo.weights).toContain("400");
  });

  it("returns null fields and empty arrays for empty CSS", () => {
    const typo = extractTypography(makeTree(""));
    expect(typo.headingFamily).toBeNull();
    expect(typo.webFontRefs).toEqual([]);
    expect(typo.weights).toEqual([]);
  });
});
