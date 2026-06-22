import { z } from "zod";
import type { ProductData } from "@api/scrapers/dto/product-data.dto";

function toProductData(fields: {
  title?: string | null;
  vendor?: string | null;
  price?: string | null;
  images: string[];
  options?: { name: string; values: string[] }[];
}): ProductData {
  return {
    title: fields.title ?? null,
    vendor: fields.vendor ?? null,
    price: fields.price ?? null,
    featuredImage: fields.images[0] ?? null,
    images: fields.images,
    options: fields.options ?? [],
  };
}

const shopifyProductSchema = z
  .object({
    title: z.string().nullish(),
    vendor: z.string().nullish(),
    variants: z.array(z.object({ price: z.string().optional() })).optional(),
    images: z.array(z.object({ src: z.string().optional() })).optional(),
    options: z.array(z.object({ name: z.string(), values: z.array(z.string()) })).optional(),
  })
  .transform(product =>
    toProductData({
      title: product.title,
      vendor: product.vendor,
      price: product.variants?.[0]?.price,
      images: (product.images ?? []).map(image => image.src).filter((src): src is string => !!src),
      options: product.options,
    }),
  );

export const shopifyProductResponseSchema = z.object({
  product: shopifyProductSchema.nullish(),
});

export const jsonLdProductSchema = z
  .object({
    "@type": z.literal("Product"),
    name: z.string().nullish(),
    brand: z.object({ name: z.string().nullish() }).nullish(),
    offers: z.object({ price: z.union([z.string(), z.number()]).nullish() }).nullish(),
    image: z.union([z.string(), z.array(z.string())]).nullish(),
  })
  .transform(product =>
    toProductData({
      title: product.name,
      vendor: product.brand?.name,
      price: product.offers?.price?.toString(),
      images: [product.image ?? []].flat(),
    }),
  );
