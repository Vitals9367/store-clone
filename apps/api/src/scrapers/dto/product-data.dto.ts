export interface ProductData {
  title: string | null;
  vendor: string | null;
  price: string | null;
  featuredImage: string | null;
  images: string[];
  options: { name: string; values: string[] }[];
}
