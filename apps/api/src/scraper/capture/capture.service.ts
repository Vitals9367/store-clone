import { Injectable } from "@nestjs/common";
import type { NodeTree } from "@api/scraper/models/node-tree.model";
import { BrowserSession } from "@api/scraper/capture/browser.session";
import { DomWalker } from "@api/scraper/capture/dom.walker";
import { StylesheetService } from "@api/scraper/capture/stylesheet.service";
import { slugFor } from "@api/common/utils/slug.util";
import type { ICapture } from "@api/scraper/interfaces/capture.interface";

@Injectable()
export class CaptureService implements ICapture {
  constructor(
    private readonly browser: BrowserSession,
    private readonly walker: DomWalker,
    private readonly stylesheets: StylesheetService,
  ) {}

  async capture(url: string): Promise<NodeTree> {
    const slug = slugFor(url);
    const { browser, page } = await this.browser.open(url);

    try {
      const raw = await this.walker.walk(page);
      const cssBundle = await this.stylesheets.assemble(raw);

      return {
        version: "2.0",
        source: url,
        slug,
        capturedAt: new Date().toISOString(),
        viewport: { width: 1440, height: 900 },
        root: raw.root,
        nodes: raw.nodes,
        cssBundle,
        headHtml: raw.headHtml,
      };
    } finally {
      await browser.close();
    }
  }
}
