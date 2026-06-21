import { describe, it, expect } from "vitest";
import { buildProductJsonUrl, parseProductData } from "./product.extractor";

describe("buildProductJsonUrl", () => {
  it("appends .json to a clean product URL", () => {
    expect(buildProductJsonUrl("https://store.myshopify.com/products/crystal-eraser")).toBe(
      "https://store.myshopify.com/products/crystal-eraser.json"
    );
  });

  it("strips query string before appending .json", () => {
    expect(buildProductJsonUrl("https://store.myshopify.com/products/crystal-eraser?variant=123")).toBe(
      "https://store.myshopify.com/products/crystal-eraser.json"
    );
  });

  it("strips trailing slash before appending .json", () => {
    expect(buildProductJsonUrl("https://store.myshopify.com/products/crystal-eraser/")).toBe(
      "https://store.myshopify.com/products/crystal-eraser.json"
    );
  });
});

describe("parseProductData", () => {
  const rawProduct = {
    title: "Crystal Hair Eraser",
    vendor: "Bleame",
    variants: [{ price: "29.99" }, { price: "49.99" }],
    images: [{ src: "https://cdn.shopify.com/image1.jpg" }, { src: "https://cdn.shopify.com/image2.jpg" }],
    options: [{ name: "Size", values: ["S", "M", "L"] }],
  };

  it("extracts title and vendor", () => {
    const result = parseProductData(rawProduct);
    expect(result.title).toBe("Crystal Hair Eraser");
    expect(result.vendor).toBe("Bleame");
  });

  it("picks the first variant price", () => {
    const result = parseProductData(rawProduct);
    expect(result.price).toBe("29.99");
  });

  it("picks the first image as featuredImage", () => {
    const result = parseProductData(rawProduct);
    expect(result.featuredImage).toBe("https://cdn.shopify.com/image1.jpg");
  });

  it("collects all image srcs", () => {
    const result = parseProductData(rawProduct);
    expect(result.images).toEqual([
      "https://cdn.shopify.com/image1.jpg",
      "https://cdn.shopify.com/image2.jpg",
    ]);
  });

  it("maps options", () => {
    const result = parseProductData(rawProduct);
    expect(result.options).toEqual([{ name: "Size", values: ["S", "M", "L"] }]);
  });

  it("handles missing variants and images gracefully", () => {
    const result = parseProductData({ title: "Minimal" });
    expect(result.price).toBeNull();
    expect(result.featuredImage).toBeNull();
    expect(result.images).toEqual([]);
    expect(result.options).toEqual([]);
  });
});
