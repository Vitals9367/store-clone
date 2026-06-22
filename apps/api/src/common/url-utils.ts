import { CSS_URL_REGEX, URL_ABSOLUTE_PREFIX_REGEX } from "@api/common/regex";

export function normalizeShopifyUrl(raw: string): string {
  const withProtocol = raw.startsWith("//") ? `https:${raw}` : raw;

  try {
    const url = new URL(withProtocol);
    url.searchParams.delete("width");
    url.searchParams.delete("height");
    url.searchParams.delete("crop");

    return url.toString();
  } catch {
    return withProtocol;
  }
}

export function deduped<T>(items: T[]): T[] {
  return [...new Set(items)];
}

/** Rewrites relative `url(...)` references in CSS to absolute, based on the sheet's own URL. */
export function resolveRelativeUrls(css: string, sheetHref: string): string {
  return css.replace(CSS_URL_REGEX, (m, q, ref) => {
    if (URL_ABSOLUTE_PREFIX_REGEX.test(ref)) return m;
    try {
      return `url(${q}${new URL(ref, sheetHref).href}${q})`;
    } catch {
      return m;
    }
  });
}
