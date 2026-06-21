import { describe, it, expect } from "vitest";
import { extractMeta } from "@api/scraper/extractors/meta.extractor";

const SAMPLE_HEAD = `
<title>Crystal Hair Eraser &amp; Skin Smoother | Bleame</title>
<meta name="description" content="Remove body hair painlessly with the Crystal Hair Eraser.">
<meta property="og:title" content="Crystal Hair Eraser">
<meta property="og:image" content="https://cdn.shopify.com/s/files/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://bleame.com/products/crystal-hair-eraser">
<link rel="icon" href="/cdn/shop/files/favicon.ico">
<script type="application/ld+json">{"@type":"Product","name":"Crystal Hair Eraser"}</script>
`;

describe("extractMeta", () => {
  it("extracts and entity-decodes the title", () => {
    expect(extractMeta(SAMPLE_HEAD).title).toBe("Crystal Hair Eraser & Skin Smoother | Bleame");
  });

  it("extracts the description", () => {
    expect(extractMeta(SAMPLE_HEAD).description).toBe(
      "Remove body hair painlessly with the Crystal Hair Eraser."
    );
  });

  it("extracts OG and Twitter tags", () => {
    const meta = extractMeta(SAMPLE_HEAD);
    expect(meta.og["og:title"]).toBe("Crystal Hair Eraser");
    expect(meta.og["og:image"]).toBe("https://cdn.shopify.com/s/files/og.jpg");
    expect(meta.twitter["twitter:card"]).toBe("summary_large_image");
  });

  it("extracts canonical, favicon, and JSON-LD", () => {
    const meta = extractMeta(SAMPLE_HEAD);
    expect(meta.canonical).toBe("https://bleame.com/products/crystal-hair-eraser");
    expect(meta.favicon).toBe("/cdn/shop/files/favicon.ico");
    expect(meta.jsonLd).toHaveLength(1);
    expect((meta.jsonLd[0] as Record<string, unknown>)["@type"]).toBe("Product");
  });

  it("returns nulls and empty collections for empty head HTML", () => {
    const meta = extractMeta("");
    expect(meta.title).toBeNull();
    expect(meta.og).toEqual({});
    expect(meta.jsonLd).toEqual([]);
  });
});
