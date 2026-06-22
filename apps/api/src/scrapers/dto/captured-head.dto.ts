export interface RawMetaTag {
  key: string;
  content: string;
}

export interface RawLink {
  rel: string;
  href: string;
}

export interface CapturedHead {
  title: string | null;
  metaTags: RawMetaTag[];
  links: RawLink[];
  jsonLdRaw: string[];
}
