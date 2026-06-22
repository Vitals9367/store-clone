import type { ProductData } from "@api/scrapers/dto/product-data.dto";

export function buildProductContext(product?: ProductData | null): object {
  if (!product) return {};

  return {
    title: product.title ?? "",
    vendor: product.vendor ?? "",
    featured_image: product.featuredImage ?? "",
    images: product.images ?? [],
    price: product.price ?? "0.00",
    variants: [],
    options: product.options ?? [],
  };
}
