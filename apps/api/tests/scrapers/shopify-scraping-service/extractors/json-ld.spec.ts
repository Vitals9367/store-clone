import { describe, it, expect } from "vitest";
import { parseJsonLd } from "@api/scrapers/shopify-scraping-service/utils/json-ld.util";

describe("parseJsonLd", () => {
  it("parses valid JSON-LD blocks", () => {
    const block = { "@type": "Product", name: "Widget" };
    expect(parseJsonLd([JSON.stringify(block)])).toEqual([block]);
  });

  it("skips malformed blocks", () => {
    const valid = { "@type": "Product" };
    expect(parseJsonLd(["NOT JSON {{{", JSON.stringify(valid)])).toEqual([valid]);
  });

  it("returns empty array for no blocks", () => {
    expect(parseJsonLd([])).toEqual([]);
  });
});
