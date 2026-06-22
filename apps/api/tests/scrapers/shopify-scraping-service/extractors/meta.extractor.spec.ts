import { describe, it, expect } from "vitest";
import { MetaExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/meta.extractor";
import type { CapturedHead } from "@api/scrapers/dto/captured-head.dto";
import { makeCaptureContext, makeCapturedHead } from "@tests/helpers/capture-context";

const service = new MetaExtractorService();

const ctxWith = (head: Partial<CapturedHead>) =>
  makeCaptureContext({ head: makeCapturedHead(head) });

describe("MetaExtractorService – title", () => {
  it("returns the captured title", async () => {
    const result = await service.extract(ctxWith({ title: "My Product" }));
    expect(result.title).toBe("My Product");
  });

  it("returns null when title is absent", async () => {
    const result = await service.extract(ctxWith({ title: null }));
    expect(result.title).toBeNull();
  });
});

describe("MetaExtractorService – description", () => {
  it("returns the description meta tag content", async () => {
    const result = await service.extract(ctxWith({
      metaTags: [{ key: "description", content: "A great product" }],
    }));
    expect(result.description).toBe("A great product");
  });

  it("returns null when description is absent", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.description).toBeNull();
  });
});

describe("MetaExtractorService – og: prefix", () => {
  it("groups og: tags into the og map", async () => {
    const result = await service.extract(ctxWith({
      metaTags: [
        { key: "og:title", content: "OG Title" },
        { key: "og:description", content: "OG Desc" },
        { key: "og:image", content: "https://example.com/img.jpg" },
      ],
    }));
    expect(result.og["og:title"]).toBe("OG Title");
    expect(result.og["og:description"]).toBe("OG Desc");
    expect(result.og["og:image"]).toBe("https://example.com/img.jpg");
  });

  it("keeps the first value when a key repeats", async () => {
    const result = await service.extract(ctxWith({
      metaTags: [
        { key: "og:title", content: "First" },
        { key: "og:title", content: "Second" },
      ],
    }));
    expect(result.og["og:title"]).toBe("First");
  });

  it("returns empty object when no og: tags are present", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.og).toEqual({});
  });

  it("does not mix twitter: tags into the og map", async () => {
    const result = await service.extract(ctxWith({
      metaTags: [
        { key: "og:title", content: "OG" },
        { key: "twitter:card", content: "summary" },
      ],
    }));
    expect(result.og).toEqual({ "og:title": "OG" });
  });
});

describe("MetaExtractorService – twitter: prefix", () => {
  it("groups twitter: tags into the twitter map", async () => {
    const result = await service.extract(ctxWith({
      metaTags: [{ key: "twitter:card", content: "summary_large_image" }],
    }));
    expect(result.twitter["twitter:card"]).toBe("summary_large_image");
  });

  it("returns empty object when no twitter: tags are present", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.twitter).toEqual({});
  });
});

describe("MetaExtractorService – canonical", () => {
  it("returns the canonical link href", async () => {
    const result = await service.extract(ctxWith({
      links: [{ rel: "canonical", href: "https://example.com/page" }],
    }));
    expect(result.canonical).toBe("https://example.com/page");
  });

  it("returns null when canonical is absent", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.canonical).toBeNull();
  });
});

describe("MetaExtractorService – favicon", () => {
  it("returns the shortcut icon href", async () => {
    const result = await service.extract(ctxWith({
      links: [{ rel: "shortcut icon", href: "/favicon.ico" }],
    }));
    expect(result.favicon).toBe("/favicon.ico");
  });

  it("falls back to a plain icon rel", async () => {
    const result = await service.extract(ctxWith({
      links: [{ rel: "icon", href: "/favicon.png" }],
    }));
    expect(result.favicon).toBe("/favicon.png");
  });

  it("returns null when no favicon link is present", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.favicon).toBeNull();
  });
});

describe("MetaExtractorService – jsonLd", () => {
  it("parses raw JSON-LD blocks", async () => {
    const block = { "@type": "Product", name: "Widget" };
    const result = await service.extract(ctxWith({ jsonLdRaw: [JSON.stringify(block)] }));
    expect(result.jsonLd).toEqual([block]);
  });

  it("skips malformed JSON-LD blocks", async () => {
    const valid = { "@type": "Product" };
    const result = await service.extract(ctxWith({ jsonLdRaw: ["NOT JSON {{{", JSON.stringify(valid)] }));
    expect(result.jsonLd).toEqual([valid]);
  });

  it("returns empty array when no JSON-LD blocks are present", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.jsonLd).toEqual([]);
  });
});

describe("MetaExtractorService – empty head returns null/empty, never throws", () => {
  it("returns all null/empty for a fully empty head", async () => {
    const result = await service.extract(ctxWith({}));
    expect(result.title).toBeNull();
    expect(result.description).toBeNull();
    expect(result.og).toEqual({});
    expect(result.twitter).toEqual({});
    expect(result.canonical).toBeNull();
    expect(result.favicon).toBeNull();
    expect(result.jsonLd).toEqual([]);
  });
});
