import { Injectable } from "@nestjs/common";
import { chromium, type Page } from "playwright";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import type { PageDocument } from "../models/PageDocument";
import { ClonerPaths } from "../cloner-paths.service";
import { BrowserSession } from "./BrowserSession";

const VIEWPORT = { width: 1440, height: 900 };

/**
 * Screenshots the preview HTML and the live original at 1440px, pixel-diffs
 * them, and writes a diff PNG. Returns the % mismatch.
 */
@Injectable()
export class VerifyService {
  constructor(private paths: ClonerPaths) {}

  async verify(slug: string): Promise<number> {
    const doc: PageDocument = JSON.parse(readFileSync(this.paths.sample(slug), "utf8"));
    const outDir = this.paths.outDir(slug);
    mkdirSync(outDir, { recursive: true });

    const oursPath = join(outDir, "ours.png");
    const origPath = join(outDir, "original.png");
    await this.shoot("file://" + this.paths.previewHtml(slug), oursPath);
    await this.shoot(doc.source, origPath);

    const a = PNG.sync.read(readFileSync(oursPath));
    const b = PNG.sync.read(readFileSync(origPath));
    const w = Math.min(a.width, b.width);
    const h = Math.min(a.height, b.height);

    const diff = new PNG({ width: w, height: h });
    const mismatched = pixelmatch(fit(a, w, h).data, fit(b, w, h).data, diff.data, w, h, { threshold: 0.1 });
    writeFileSync(join(outDir, "diff.png"), PNG.sync.write(diff));

    const pct = (mismatched / (w * h)) * 100;
    console.log(`${slug}: ${pct.toFixed(2)}% mismatch (${mismatched}/${w * h}px) -> ${join(outDir, "diff.png")}`);
    return pct;
  }

  private async shoot(url: string, out: string): Promise<void> {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: VIEWPORT });
    await BrowserSession.installNameShim(page);
    try {
      await page.goto(url, { waitUntil: "load", timeout: 60_000 });
      await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
      if (!url.startsWith("file:")) await BrowserSession.dismissPopups(page);
      await this.scroll(page);
      await page.screenshot({ path: out, fullPage: true });
    } finally {
      await browser.close();
    }
  }

  private scroll(page: Page): Promise<void> {
    return page.evaluate(async () => {
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      let y = 0;
      while (y < document.body.scrollHeight) { window.scrollTo(0, y); await sleep(200); y += 800; }
      window.scrollTo(0, 0);
      await sleep(600);
    });
  }
}

/** Crop a PNG to w×h (top-left), white-padding any shortfall. */
function fit(png: PNG, w: number, h: number): PNG {
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const di = (w * y + x) << 2;
      if (x < png.width && y < png.height) {
        const si = (png.width * y + x) << 2;
        out.data[di] = png.data[si]!;
        out.data[di + 1] = png.data[si + 1]!;
        out.data[di + 2] = png.data[si + 2]!;
        out.data[di + 3] = png.data[si + 3]!;
      } else {
        out.data[di] = out.data[di + 1] = out.data[di + 2] = out.data[di + 3] = 255;
      }
    }
  }
  return out;
}
