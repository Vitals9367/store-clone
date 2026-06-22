import type { CrossOriginHref } from "@api/scrapers/shopify-scraping-service/dom.walker";
import { resolveRelativeUrls } from "@api/common/url-utils";
import { httpClient } from "@api/common/http.client";

export async function assembleCssBundle(
  inlineCss: string[],
  crossOriginHrefs: CrossOriginHref[],
): Promise<string> {
  const slots = [...inlineCss];

  await Promise.all(
    crossOriginHrefs.map(({ index, href }) =>
      fetchCss(href).then(css => {
        if (css) slots[index] = css;
      }),
    ),
  );

  return slots.filter(Boolean).join("\n");
}

async function fetchCss(href: string): Promise<string | null> {
  try {
    const { data } = await httpClient.get<string>(href, { responseType: "text" });
    return resolveRelativeUrls(data, href);
  } catch {
    return null;
  }
}
