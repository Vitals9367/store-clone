import { Injectable } from "@nestjs/common";
import { mkdirSync, writeFileSync } from "fs";
import type { PageDocument } from "../models/PageDocument";
import { ClonerPaths } from "../cloner-paths.service";
import { BrowserSession } from "./BrowserSession";
import { DomWalker } from "./DomWalker";
import { StylesheetService } from "./StylesheetService";
import { AssetService } from "./AssetService";
import { WidgetDetector } from "./WidgetDetector";
import { ProductBinder } from "./ProductBinder";

export function slugFor(url: string): string {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "").split(".")[0];
  const handle = u.pathname.split("/").filter(Boolean).pop() ?? "page";
  return `${host}-${handle}`;
}

/**
 * Orchestrates the capture pipeline: open + hydrate the page, walk the DOM,
 * assemble + localize CSS/assets, detect widgets, bind product data, and write
 * the PageDocument to samples/<slug>.json.
 */
@Injectable()
export class CaptureService {
  constructor(
    private browser: BrowserSession,
    private walker: DomWalker,
    private stylesheets: StylesheetService,
    private assets: AssetService,
    private widgets: WidgetDetector,
    private binder: ProductBinder,
    private paths: ClonerPaths
  ) {}

  async capture(url: string): Promise<PageDocument> {
    const slug = slugFor(url);
    const { browser, page, networkAssets } = await this.browser.open(url);

    try {
      const raw = await this.walker.walk(page);
      const rawCss = await this.stylesheets.assemble(raw);
      const { assets, cssBundle, fonts } = await this.assets.collect(slug, rawCss, raw.nodes, networkAssets);
      const widgets = this.widgets.detect(raw.nodes);
      const { product } = await this.binder.bind(url, raw.nodes);

      const doc: PageDocument = {
        version: "2.0",
        source: url,
        slug,
        capturedAt: new Date().toISOString(),
        viewport: { width: 1440, height: 900 },
        root: raw.root,
        nodes: raw.nodes,
        cssBundle,
        fonts,
        assets,
        widgets,
        product: product ?? undefined,
        headHtml: raw.headHtml,
      };

      mkdirSync(this.paths.samplesDir(), { recursive: true });
      writeFileSync(this.paths.sample(slug), JSON.stringify(doc, null, 2));
      return doc;
    } finally {
      await browser.close();
    }
  }
}
