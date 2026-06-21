import { describe, it, expect } from "vitest";
import { extractMeta } from "@api/scraper/extractors/meta.extractor";

const SAMPLE_HEAD = `
<title>Crystal Hair Eraser &amp; Skin Smoother | Bleame</title>
<meta name="description" content="Remove body hair painlessly with the Crystal Hair Eraser.">
<meta property="og:title" content="Crystal Hair Eraser">
<meta property="og:description" content="Pain-free hair removal.">
<meta property="og:image" content="https://cdn.shopify.com/s/files/og.jpg">
<meta property="og:url" content="https://bleame.com/products/crystal-hair-eraser">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Crystal Hair Eraser">
<link rel="canonical" href="https://bleame.com/products/crystal-hair-eraser">
<link rel="icon" href="/cdn/shop/files/favicon.ico">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Product","name":"Crystal Hair Eraser","offers":{"@type":"Offer","price":"29.99"}}
</script>
`;

describe("MetaExtractor — pure function", () => {
  it("extracts the page title", () => {
    expect(extractMeta(SAMPLE_HEAD).title).toBe("Crystal Hair Eraser & Skin Smoother | Bleame");
  });

  it("decodes HTML entities in the title", () => {
    expect(extractMeta("<title>A &amp; B &lt;C&gt;</title>").title).toBe("A & B <C>");
  });

  it("extracts the meta description", () => {
    expect(extractMeta(SAMPLE_HEAD).description).toBe("Remove body hair painlessly with the Crystal Hair Eraser.");
  });

  it("extracts OG tags", () => {
    const meta = extractMeta(SAMPLE_HEAD);
    expect(meta.og["og:title"]).toBe("Crystal Hair Eraser");
    expect(meta.og["og:image"]).toBe("https://cdn.shopify.com/s/files/og.jpg");
    expect(meta.og["og:url"]).toBe("https://bleame.com/products/crystal-hair-eraser");
  });

  it("extracts Twitter Card tags", () => {
    const meta = extractMeta(SAMPLE_HEAD);
    expect(meta.twitter["twitter:card"]).toBe("summary_large_image");
    expect(meta.twitter["twitter:title"]).toBe("Crystal Hair Eraser");
  });

  it("extracts canonical URL", () => {
    expect(extractMeta(SAMPLE_HEAD).canonical).toBe("https://bleame.com/products/crystal-hair-eraser");
  });

  it("extracts favicon", () => {
    expect(extractMeta(SAMPLE_HEAD).favicon).toBe("/cdn/shop/files/favicon.ico");
  });

  it("parses JSON-LD blocks", () => {
    const meta = extractMeta(SAMPLE_HEAD);
    expect(meta.jsonLd).toHaveLength(1);
    const ld = meta.jsonLd[0] as Record<string, unknown>;
    expect(ld["@type"]).toBe("Product");
    expect(ld["name"]).toBe("Crystal Hair Eraser");
  });

  it("returns nulls and empty collections for empty head HTML", () => {
    const meta = extractMeta("");
    expect(meta.title).toBeNull();
    expect(meta.description).toBeNull();
    expect(meta.og).toEqual({});
    expect(meta.twitter).toEqual({});
    expect(meta.canonical).toBeNull();
    expect(meta.favicon).toBeNull();
    expect(meta.jsonLd).toEqual([]);
  });

  it("handles reversed attribute order in meta tags", () => {
    expect(extractMeta(`<meta content="My Description" name="description">`).description).toBe("My Description");
  });

  it("handles reversed attribute order in OG tags", () => {
    expect(extractMeta(`<meta content="My OG Title" property="og:title">`).og["og:title"]).toBe("My OG Title");
  });

  it("handles reversed attribute order in canonical link", () => {
    expect(extractMeta(`<link href="https://example.com/page" rel="canonical">`).canonical).toBe("https://example.com/page");
  });

  it("handles shortcut icon", () => {
    expect(extractMeta(`<link rel="shortcut icon" href="/favicon.png">`).favicon).toBe("/favicon.png");
  });

  it("skips malformed JSON-LD blocks without throwing", () => {
    expect(extractMeta(`<script type="application/ld+json">{ invalid json }</script>`).jsonLd).toHaveLength(0);
  });

  it("collects multiple JSON-LD blocks", () => {
    const html = `
      <script type="application/ld+json">{"@type":"Product"}</script>
      <script type="application/ld+json">{"@type":"BreadcrumbList"}</script>
    `;
    expect(extractMeta(html).jsonLd).toHaveLength(2);
  });

  it("returns null title when no <title> tag is present", () => {
    expect(extractMeta("<meta name='description' content='test'>").title).toBeNull();
  });
});
