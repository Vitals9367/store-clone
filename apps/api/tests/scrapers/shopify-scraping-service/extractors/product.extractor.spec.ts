import { describe, it, expect } from "vitest";
import type { HttpService } from "@nestjs/axios";
import { of, throwError } from "rxjs";
import { ProductExtractorService } from "@api/scrapers/shopify-scraping-service/extractors/product.extractor";
import { ProductFetchException } from "@api/common/exceptions/scraping.exception";
import { makeCaptureContext, makeCapturedHead } from "@tests/helpers/capture-context";

const ctxWithJsonLd = (...blocks: unknown[]) =>
  makeCaptureContext({ head: makeCapturedHead({ jsonLdRaw: blocks.map(b => JSON.stringify(b)) }) });

const httpReturning = (response: unknown): HttpService =>
  ({ get: () => of(response) }) as unknown as HttpService;

const httpFailing = (cause: Error): HttpService =>
  ({ get: () => throwError(() => cause) }) as unknown as HttpService;

const PRODUCT_URL = "https://example.myshopify.com/products/widget.json";

describe("ProductExtractorService – JSON-LD fallback", () => {
  const service = new ProductExtractorService({} as HttpService);

  it("returns null when productJsonUrl is null and head has no JSON-LD", async () => {
    expect(await service.extract(makeCaptureContext())).toBeNull();
  });

  it("extracts product from captured JSON-LD", async () => {
    const result = await service.extract(ctxWithJsonLd({
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Widget Pro",
      brand: { name: "Acme" },
      offers: { price: "29.99" },
      image: ["https://example.com/img.jpg"],
    }));

    expect(result).toMatchObject({ title: "Widget Pro", vendor: "Acme", price: "29.99" });
  });

  it("ignores non-Product JSON-LD types", async () => {
    expect(await service.extract(ctxWithJsonLd({ "@type": "BreadcrumbList", name: "Home" }))).toBeNull();
  });
});

describe("ProductExtractorService – productJsonUrl fetch", () => {
  it("maps the fetched product json", async () => {
    const service = new ProductExtractorService(httpReturning({
      data: { product: { title: "Tee", vendor: "Acme", variants: [{ price: "19.00" }] } },
    }));

    const result = await service.extract(makeCaptureContext({ productJsonUrl: PRODUCT_URL }));

    expect(result).toMatchObject({ title: "Tee", vendor: "Acme", price: "19.00" });
  });

  it("throws ProductFetchException when the request fails", async () => {
    const service = new ProductExtractorService(httpFailing(new Error("503")));

    await expect(service.extract(makeCaptureContext({ productJsonUrl: PRODUCT_URL }))).rejects.toBeInstanceOf(
      ProductFetchException,
    );
  });

  it("throws ProductFetchException when the response has no product", async () => {
    const service = new ProductExtractorService(httpReturning({ data: {} }));

    await expect(service.extract(makeCaptureContext({ productJsonUrl: PRODUCT_URL }))).rejects.toBeInstanceOf(
      ProductFetchException,
    );
  });
});
