import type { Response } from "playwright";
import type { NetworkLog } from "@api/scrapers/browser/browser.session";
import { URL_FONT_EXTENSION_REGEX, URL_SHOPIFY_PRODUCT_JSON_REGEX } from "@api/common/regex";

export function trackResponse(response: Response, log: NetworkLog): void {
  const url = response.url();
  const contentType = response.headers()["content-type"] ?? "";

  if (URL_SHOPIFY_PRODUCT_JSON_REGEX.test(url)) {
    log.productJsonUrl = url;
    return;
  }

  if (URL_FONT_EXTENSION_REGEX.test(url) || contentType.includes("font")) {
    log.fontUrls.add(url);
    return;
  }

  if (contentType.startsWith("image/")) {
    log.imageUrls.add(url);
    return;
  }

  if (contentType.includes("javascript") || url.endsWith(".js")) {
    log.scriptUrls.add(url);
  }
}
