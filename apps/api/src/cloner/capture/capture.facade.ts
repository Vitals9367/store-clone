import { Injectable } from "@nestjs/common";
import type { NodeTree } from "../models/node-tree.model";
import { BrowserSession } from "../services/BrowserSession";
import { DomWalker } from "../services/DomWalker";
import { StylesheetService } from "../services/StylesheetService";
import { AssetService } from "../services/AssetService";
import { WidgetDetector } from "../services/WidgetDetector";
import { ProductBinder } from "../services/ProductBinder";

export function slugFor(url: string): string {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "").split(".")[0];
  const handle = u.pathname.split("/").filter(Boolean).pop() ?? "page";
  return `${host}-${handle}`;
}

@Injectable()
export class CaptureFacade {
  constructor(
    private readonly browser: BrowserSession,
    private readonly walker: DomWalker,
    private readonly stylesheets: StylesheetService,
    private readonly assets: AssetService,
    private readonly widgets: WidgetDetector,
    private readonly binder: ProductBinder,
  ) {}

  async capture(url: string): Promise<NodeTree> {
    const slug = slugFor(url);
    const { browser, page, networkAssets } = await this.browser.open(url);

    try {
      const raw = await this.walker.walk(page);
      const rawCss = await this.stylesheets.assemble(raw);
      const { assets, cssBundle, fonts } = await this.assets.collect(slug, rawCss, raw.nodes, networkAssets);
      const widgets = this.widgets.detect(raw.nodes);
      const { product } = await this.binder.bind(url, raw.nodes);

      return {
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
    } finally {
      await browser.close();
    }
  }
}
