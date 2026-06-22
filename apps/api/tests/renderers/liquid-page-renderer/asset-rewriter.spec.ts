import { describe, it, expect } from "vitest";
import { rewriteAssetUrls } from "@api/renderers/liquid-page-renderer/asset-rewriter";

describe("rewriteAssetUrls", () => {
  it("replaces a URL with /assets/<filename>", () => {
    const html = '<img src="https://cdn.example.com/logo.png">';
    const result = rewriteAssetUrls(html, { "https://cdn.example.com/logo.png": "logo.png" });
    expect(result).toBe('<img src="/assets/logo.png">');
  });

  it("replaces all occurrences of the same URL", () => {
    const url = "https://cdn.example.com/hero.jpg";
    const html = `<img src="${url}"><div style="background: url(${url})">`;
    const result = rewriteAssetUrls(html, { [url]: "hero.jpg" });
    expect(result).toBe('<img src="/assets/hero.jpg"><div style="background: url(/assets/hero.jpg)">');
  });

  it("replaces multiple keys from assetMap", () => {
    const html = '<img src="https://a.com/a.png"><img src="https://b.com/b.png">';
    const result = rewriteAssetUrls(html, {
      "https://a.com/a.png": "a.png",
      "https://b.com/b.png": "b.png",
    });
    expect(result).toBe('<img src="/assets/a.png"><img src="/assets/b.png">');
  });

  it("returns html unchanged when assetMap is empty", () => {
    const html = '<img src="https://cdn.example.com/logo.png">';
    expect(rewriteAssetUrls(html, {})).toBe(html);
  });

  it("does not modify URLs not present in assetMap", () => {
    const html = '<img src="https://other.com/other.png">';
    const result = rewriteAssetUrls(html, { "https://cdn.example.com/logo.png": "logo.png" });
    expect(result).toBe(html);
  });
});
