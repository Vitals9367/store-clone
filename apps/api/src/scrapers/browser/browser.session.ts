import { Injectable } from "@nestjs/common";
import { chromium, type Browser, type Page } from "playwright";
import { trackResponse } from "@api/scrapers/browser/handlers/track-response.handler";
import { PageNavigationException } from "@api/common/exceptions/scraping.exception";
import { HTTP_USER_AGENT } from "@api/common/http.constants";
import {
  forceAnimationsToEnd,
  removeFullscreenOverlays,
  scrollToTriggerLazyLoad,
  swapLazyImageSources,
  waitForFonts,
} from "@api/scrapers/browser/page-actions";

const VIEWPORT = { width: 1440, height: 900 };

export interface NetworkLog {
  productJsonUrl: string | null;
  fontUrls: Set<string>;
  imageUrls: Set<string>;
  scriptUrls: Set<string>;
}

export interface OpenedPage {
  browser: Browser;
  page: Page;
  networkLog: NetworkLog;
}

@Injectable()
export class BrowserSession {
  async open(url: string): Promise<OpenedPage> {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: VIEWPORT, userAgent: HTTP_USER_AGENT });

    const networkLog: NetworkLog = {
      productJsonUrl: null,
      fontUrls: new Set(),
      imageUrls: new Set(),
      scriptUrls: new Set(),
    };

    page.on("response", response => trackResponse(response, networkLog));

    try {
      await page.goto(url, { waitUntil: "load", timeout: 60_000 });
      await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
    } catch (cause) {
      await browser.close();
      throw new PageNavigationException(url, cause);
    }

    await BrowserSession.dismissPopups(page);
    await BrowserSession.hydrate(page);

    return { browser, page, networkLog };
  }

  static async dismissPopups(page: Page): Promise<void> {
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(300);
    await removeFullscreenOverlays(page);
  }

  static async hydrate(page: Page): Promise<void> {
    await scrollToTriggerLazyLoad(page);
    await swapLazyImageSources(page);
    await forceAnimationsToEnd(page);
    await waitForFonts(page);
    await removeFullscreenOverlays(page);
  }
}
