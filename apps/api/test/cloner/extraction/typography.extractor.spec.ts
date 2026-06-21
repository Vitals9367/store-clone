import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { extractTypography } from "@api/cloner/extraction/typography.extractor";
import type { NodeTree } from "@api/cloner/models/node-tree.model";

const FIXTURE = join(__dirname, "../../fixtures/bleame-crystal-hair-eraser.json");

let nodeTree: NodeTree;
beforeAll(() => {
  nodeTree = JSON.parse(readFileSync(FIXTURE, "utf8"));
});

describe("TypographyExtractor — fixture (bleame)", () => {
  it("extracts the heading font family", () => {
    expect(extractTypography(nodeTree).headingFamily).toBe("Poppins");
  });

  it("extracts the body font family", () => {
    expect(extractTypography(nodeTree).bodyFamily).toBe("Poppins");
  });

  it("extracts base font size", () => {
    expect(extractTypography(nodeTree).baseSize).toBe("16px");
  });

  it("builds a heading font stack from the family value", () => {
    const typo = extractTypography(nodeTree);
    expect(typo.headingStack).toContain("Poppins");
    expect(typo.headingStack).toContain("sans-serif");
  });

  it("builds a body font stack from the family value", () => {
    expect(extractTypography(nodeTree).bodyStack).toContain("Poppins");
  });

  it("reports web font references from @font-face declarations", () => {
    expect(extractTypography(nodeTree).webFontRefs).toContain("Poppins");
  });

  it("reports distinct weights", () => {
    const typo = extractTypography(nodeTree);
    expect(typo.weights).toContain("600");
    expect(typo.weights).toContain("400");
  });

  it("has no duplicate weights", () => {
    const typo = extractTypography(nodeTree);
    expect(typo.weights.length).toBe([...new Set(typo.weights)].length);
  });
});

describe("TypographyExtractor — pure function", () => {
  const makeTree = (css: string, fonts: NodeTree["fonts"] = []): NodeTree => ({
    version: "2.0",
    source: "",
    slug: "",
    capturedAt: "",
    viewport: { width: 1440, height: 900 },
    root: "n0",
    nodes: {},
    cssBundle: css,
    fonts,
    assets: {},
    widgets: [],
  });

  it("returns null fields for empty CSS", () => {
    const typo = extractTypography(makeTree(""));
    expect(typo.headingFamily).toBeNull();
    expect(typo.bodyFamily).toBeNull();
    expect(typo.baseSize).toBeNull();
    expect(typo.headingStack).toEqual([]);
    expect(typo.bodyStack).toEqual([]);
    expect(typo.webFontRefs).toEqual([]);
    expect(typo.weights).toEqual([]);
  });

  it("parses font-family with quotes", () => {
    const css = `:root { --heading-font-family: "Playfair Display", serif; }`;
    const typo = extractTypography(makeTree(css));
    expect(typo.headingFamily).toBe("Playfair Display");
    expect(typo.headingStack).toEqual(["Playfair Display", "serif"]);
  });

  it("extracts web font refs from fonts array", () => {
    const fonts: NodeTree["fonts"] = [
      { family: "Inter", weight: "400", style: "normal", cssText: "" },
      { family: "Inter", weight: "700", style: "normal", cssText: "" },
      { family: "Lato", weight: "400", style: "normal", cssText: "" },
    ];
    const typo = extractTypography(makeTree("", fonts));
    expect(typo.webFontRefs).toEqual(["Inter", "Lato"]);
  });

  it("deduplicates weights", () => {
    const css = `:root {
      --heading-font-weight: 600;
      --text-font-weight: 600;
      --text-font-bold-weight: 600;
    }`;
    const typo = extractTypography(makeTree(css));
    expect(typo.weights).toHaveLength(1);
    expect(typo.weights[0]).toBe("600");
  });
});
