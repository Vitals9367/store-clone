import { Injectable } from "@nestjs/common";
import { chromium, type Browser, type Page } from "playwright";
import type { IBrowserSession } from "@api/scraper/interfaces/browser-session.interface";

const VIEWPORT = { width: 1440, height: 900 };
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface NetworkLog {
  productJsonUrl: string | null;
  fontUrls: string[];
  imageUrls: string[];
  scriptUrls: string[];
}

export interface OpenedPage {
  browser: Browser;
  page: Page;
  networkLog: NetworkLog;
}

@Injectable()
export class BrowserSession implements IBrowserSession {
  async open(url: string): Promise<OpenedPage> {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: VIEWPORT, userAgent: UA });

    const networkLog: NetworkLog = {
      productJsonUrl: null,
      fontUrls: [],
      imageUrls: [],
      scriptUrls: [],
    };

    page.on("response", (response) => {
      const resUrl = response.url();
      const ct = response.headers()["content-type"] ?? "";

      if (/\/products\/[^/?#]+\.json/.test(resUrl)) {
        networkLog.productJsonUrl = resUrl;
        return;
      }

      if (/\.(woff2?|ttf|otf|eot)(\?|$)/i.test(resUrl) || ct.includes("font")) {
        if (!networkLog.fontUrls.includes(resUrl)) networkLog.fontUrls.push(resUrl);
        return;
      }

      if (ct.startsWith("image/") && !ct.includes("svg")) {
        if (!networkLog.imageUrls.includes(resUrl)) networkLog.imageUrls.push(resUrl);
        return;
      }

      if (ct.includes("javascript") || resUrl.endsWith(".js")) {
        if (!networkLog.scriptUrls.includes(resUrl)) networkLog.scriptUrls.push(resUrl);
      }
    });

    await page.goto(url, { waitUntil: "load", timeout: 60_000 });
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});

    await BrowserSession.dismissPopups(page);
    await BrowserSession.hydrate(page);

    return { browser, page, networkLog };
  }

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
