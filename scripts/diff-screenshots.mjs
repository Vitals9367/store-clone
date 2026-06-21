import { chromium } from "playwright";
import { createWriteStream, mkdirSync } from "fs";
import { join } from "path";

const PAGES = [
  {
    name: "quasi-bio-collagen-mask",
    live: "https://officialquasi.com/products/bio-collagen-mask",
    local: "output/quasi-bio-collagen-mask/preview.html",
  },
  {
    name: "mellowsleep-cloud-pillow",
    live: "https://mellowsleep.com/products/cloud-alignment-pillow",
    local: "output/mellowsleep-cloud-pillow/preview.html",
  },
  {
    name: "bleame-crystal-hair-eraser",
    live: "https://bleame.com/products/crystal-hair-eraser",
    local: "output/bleame-crystal-hair-eraser/preview.html",
  },
];

const OUT = "output/diffs";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

for (const p of PAGES) {
  console.log(`Screenshotting ${p.name}...`);

  const livePage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await livePage.goto(p.live, { waitUntil: "networkidle", timeout: 60_000 });
  await livePage.screenshot({ path: join(OUT, `${p.name}-live.png`), fullPage: true });
  await livePage.close();

  const localPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await localPage.goto(`file://${process.cwd()}/${p.local}`, { waitUntil: "networkidle", timeout: 30_000 });
  await localPage.screenshot({ path: join(OUT, `${p.name}-clone.png`), fullPage: true });
  await localPage.close();

  console.log(`  → ${OUT}/${p.name}-live.png`);
  console.log(`  → ${OUT}/${p.name}-clone.png`);
}

await browser.close();
console.log("Done.");
