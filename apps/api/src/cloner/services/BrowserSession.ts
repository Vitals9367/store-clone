import { Injectable } from "@nestjs/common";
import { chromium, type Browser, type Page } from "playwright";

const VIEWPORT = { width: 1440, height: 900 };
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface OpenedPage {
  browser: Browser;
  page: Page;
  /** URLs of fonts, images, stylesheets observed over the network. */
  networkAssets: Set<string>;
}

/**
 * Owns the headless browser lifecycle: launch, navigate, dismiss popups, and
 * hydrate (scroll to mount lazy content, force-reveal entrance animations).
 */
@Injectable()
export class BrowserSession {
  /** Launch Chromium, navigate, and fully hydrate the page for capture. */
  async open(url: string): Promise<OpenedPage> {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: VIEWPORT, userAgent: UA });
    await BrowserSession.installNameShim(page);

    const networkAssets = new Set<string>();
    page.on("response", (res) => {
      const type = res.request().resourceType();
      if (type === "font" || type === "image" || type === "stylesheet") {
        networkAssets.add(res.url());
      }
    });

    await page.goto(url, { waitUntil: "load", timeout: 60_000 });
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});

    await BrowserSession.dismissPopups(page);
    await BrowserSession.hydrate(page);

    return { browser, page, networkAssets };
  }

  /** tsx/esbuild keepNames injects __name() into serialized page.evaluate fns. */
  static async installNameShim(page: Page): Promise<void> {
    await page.addInitScript("window.__name = window.__name || ((f) => f);");
  }

  /** Close email-capture popups / spin-wheels / cookie banners obscuring the page. */
  static async dismissPopups(page: Page): Promise<void> {
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(500);

    const closeSelectors = [
      '[aria-label*="close" i]', '[aria-label*="dismiss" i]',
      'button[class*="close" i]', 'button[class*="dismiss" i]',
      '.modal__close', '.popup-close', '.needsclick[role="button"]',
      'svg[class*="close" i]',
    ];
    for (const sel of closeSelectors) {
      const el = page.locator(sel).first();
      if (await el.isVisible().catch(() => false)) {
        await el.click({ timeout: 1000 }).catch(() => {});
        await page.waitForTimeout(300);
      }
    }

    // Fallback: strip full-viewport fixed overlays + re-enable body scroll.
    await page.evaluate(() => {
      document.querySelectorAll<HTMLElement>("body *").forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed") return;
        const z = parseInt(cs.zIndex, 10);
        const r = el.getBoundingClientRect();
        const coversViewport = r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9;
        const isOverlay = z >= 1000 || cs.backgroundColor.includes("rgba");
        if (coversViewport && isOverlay) el.remove();
      });
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    });
    await page.waitForTimeout(300);
  }

  /** Step-scroll to mount lazy content, force eager images, reveal animations. */
  static async hydrate(page: Page): Promise<void> {
    await page.evaluate(async () => {
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const step = 800;
      let y = 0;
      const height = () => document.body.scrollHeight;
      while (y < height()) {
        window.scrollTo(0, y);
        await sleep(300);
        y += step;
      }
      window.scrollTo(0, 0);

      document.querySelectorAll("img").forEach((img) => {
        img.loading = "eager";
        const ds = img.getAttribute("data-src");
        const dss = img.getAttribute("data-srcset");
        if (ds) img.src = ds;
        if (dss) img.srcset = dss;
      });

      // Force-reveal entrance animations (GemPages/Shogun leave sections at
      // opacity:0 + transform until reveal JS fires — which won't run here).
      document.querySelectorAll<HTMLElement>("*").forEach((el) => {
        const cs = getComputedStyle(el);
        const animated = cs.animationName !== "none" || cs.transitionDuration !== "0s";
        const faded = parseFloat(cs.opacity) < 1;
        if (faded && animated) {
          el.style.setProperty("opacity", "1", "important");
          if (cs.transform !== "none") el.style.setProperty("transform", "none", "important");
        }
      });

      await (document as Document & { fonts: FontFaceSet }).fonts.ready;
      await sleep(500);
    });
  }
}
