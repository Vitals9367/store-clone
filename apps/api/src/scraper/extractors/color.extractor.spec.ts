import { describe, it, expect } from "vitest";
import { extractColors } from "@api/scraper/extractors/color.extractor";

describe("extractColors", () => {
  it("returns empty array for empty CSS", () => {
    expect(extractColors("")).toEqual([]);
  });

  it("extracts a single colour from a minimal :root block", () => {
    const tokens = extractColors(`:root { --brand-color: 255, 0, 128; }`);
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.hex).toBe("#ff0080");
    expect(tokens[0]!.role).toBe("brand");
    expect(tokens[0]!.name).toBe("--brand-color");
  });

  it("strips --root- prefix and dedupes identical hex+role tokens", () => {
    const css = `:root { --accent: 100, 100, 100; --root-accent: 100, 100, 100; }`;
    const accent = extractColors(css).filter((t) => t.hex === "#646464");
    expect(accent).toHaveLength(1);
  });

  it("ignores non-RGB values", () => {
    const css = `:root { --spacing: 16px; --font: Poppins; --color: 255, 255, 255; }`;
    const tokens = extractColors(css);
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.hex).toBe("#ffffff");
  });
});
