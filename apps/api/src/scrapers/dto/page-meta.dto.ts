export interface PageMeta {
  title: string | null;
  description: string | null;
  og: Record<string, string>;
  twitter: Record<string, string>;
  canonical: string | null;
  favicon: string | null;
  jsonLd: unknown[];
}
