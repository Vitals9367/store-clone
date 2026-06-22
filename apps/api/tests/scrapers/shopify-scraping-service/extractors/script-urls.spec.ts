import { describe, it, expect } from "vitest";
import { normalizeScriptUrls } from "@api/scrapers/shopify-scraping-service/utils/script-urls.util";

describe("normalizeScriptUrls", () => {
  it("prefixes protocol-relative head srcs with https:", () => {
    expect(normalizeScriptUrls(["//cdn.example.com/a.js"], [])).toEqual(["https://cdn.example.com/a.js"]);
  });

  it("leaves absolute urls untouched", () => {
    expect(normalizeScriptUrls(["https://example.com/a.js"], [])).toEqual(["https://example.com/a.js"]);
  });

  it("merges head and network urls, deduped", () => {
    const result = normalizeScriptUrls(
      ["https://example.com/a.js"],
      ["https://example.com/a.js", "https://example.com/b.js"],
    );
    expect(result).toEqual(["https://example.com/a.js", "https://example.com/b.js"]);
  });
});
