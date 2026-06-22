import type { Page } from "playwright";

const SCROLL_STEP_PX = 800;
const SCROLL_DELAY_MS = 200;

export async function scrollToTriggerLazyLoad(page: Page): Promise<void> {
  const pageHeight = await page.evaluate(() => document.body.scrollHeight);

  for (let y = 0; y < pageHeight; y += SCROLL_STEP_PX) {
    await page.evaluate((scrollY: number) => window.scrollTo(0, scrollY), y);
    await page.waitForTimeout(SCROLL_DELAY_MS);
  }

  await page.evaluate(() => window.scrollTo(0, 0));
}

export async function swapLazyImageSources(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const img of document.querySelectorAll<HTMLImageElement>("img")) {
      img.loading = "eager";
      if (img.dataset["src"]) img.src = img.dataset["src"];
      if (img.dataset["srcset"]) img.srcset = img.dataset["srcset"];
    }
  });
}

export async function forceAnimationsToEnd(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLElement>("*")) {
      if (el.closest('dialog,[role="dialog"],[aria-modal="true"]')) continue;

      const style = getComputedStyle(el);
      if (style.position === "fixed" || style.position === "sticky") continue;

      const opacity = parseFloat(style.opacity);
      const isCssAnimated = style.animationName !== "none" || style.transitionDuration !== "0s";
      const isScrollRevealHidden = el.style.opacity === "0" && /translate|scale/.test(el.style.transform);

      if (opacity < 1 && (isCssAnimated || isScrollRevealHidden)) {
        el.style.setProperty("opacity", "1", "important");
        el.style.setProperty("transform", "none", "important");
      }
    }
  });
}

export async function waitForFonts(page: Page): Promise<void> {
  await page.waitForFunction(() => document.fonts.status === "loaded").catch(() => {});
}

const POPUP_SELECTOR = 'dialog,[role="dialog"],[aria-modal="true"],[class*="popup" i],[class*="newsletter" i]';

export async function removeFullscreenOverlays(page: Page): Promise<void> {
  await page.evaluate((popupSelector: string) => {
    for (const popup of document.querySelectorAll<HTMLElement>(popupSelector)) {
      popup.remove();
    }

    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      if (getComputedStyle(el).position !== "fixed") continue;

      const rect = el.getBoundingClientRect();
      const coversViewport =
        rect.width >= window.innerWidth * 0.9 && rect.height >= window.innerHeight * 0.9;

      if (coversViewport) el.remove();
    }

    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }, POPUP_SELECTOR);
}
