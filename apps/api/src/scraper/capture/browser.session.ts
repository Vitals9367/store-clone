import { Injectable } from "@nestjs/common";
import { chromium, type Browser, type Page } from "playwright";
import type { IBrowserSession } from "@api/scraper/interfaces/browser-session.interface";

const VIEWPORT = { width: 1440, height: 900 };
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface OpenedPage {
  browser: Browser;
  page: Page;
}

@Injectable()
export class BrowserSession implements IBrowserSession {
  async open(url: string): Promise<OpenedPage> {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: VIEWPORT, userAgent: UA });

    await page.goto(url, { waitUntil: "load", timeout: 60_000 });
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});

    await BrowserSession.dismissPopups(page);
    await BrowserSession.hydrate(page);

    return { browser, page };
  }

  // Press Escape then strip any full-viewport fixed overlays + restore scroll.
  static async dismissPopups(page: Page): Promise<void> {
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(300);

    await page.evaluate(() => {
      document.querySelectorAll<HTMLElement>("body *").forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed") return;
        const r = el.getBoundingClientRect();
        const coversViewport =
          r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9;
        if (coversViewport) el.remove();
      });
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    });
  }

  // Scroll to trigger lazy content, force lazy images, reveal entrance animations.
  static async hydrate(page: Page): Promise<void> {
    await page.evaluate(async () => {
      const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

      for (let y = 0; y < document.body.scrollHeight; y += 800) {
        window.scrollTo(0, y);
        await sleep(200);
      }
      window.scrollTo(0, 0);

      document.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
        img.loading = "eager";
        const ds = img.getAttribute("data-src");
        const dss = img.getAttribute("data-srcset");
        if (ds) img.src = ds;
        if (dss) img.srcset = dss;
      });

      // GemPages/Shogun leave sections at opacity:0 until reveal JS fires.
      document.querySelectorAll<HTMLElement>("*").forEach((el) => {
        const cs = getComputedStyle(el);
        const hidden = parseFloat(cs.opacity) < 1;
        const animated = cs.animationName !== "none" || cs.transitionDuration !== "0s";
        if (hidden && animated) {
          el.style.setProperty("opacity", "1", "important");
          el.style.setProperty("transform", "none", "important");
        }
      });

      await (document as Document & { fonts: FontFaceSet }).fonts.ready;
      await sleep(300);
    });
  }
}
