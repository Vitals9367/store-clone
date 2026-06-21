import { Injectable } from "@nestjs/common";
import { BrowserSession } from "@api/scraper/capture/browser.session";
import { DomWalker } from "@api/scraper/capture/dom.walker";
import { StylesheetService } from "@api/scraper/capture/stylesheet.service";
import { ProductExtractor } from "@api/scraper/extractors/product.extractor";
import { ColorExtractor } from "@api/scraper/extractors/color.extractor";
import { TypographyExtractor } from "@api/scraper/extractors/typography.extractor";
import { MetaExtractor } from "@api/scraper/extractors/meta.extractor";
import { slugFor } from "@api/common/utils/slug.util";
import type { StoreExtract } from "@api/scraper/dto/store-extract.dto";
import type { IScraper } from "@api/scraper/interfaces/scraper.interface";
import type { NodeTree, TreeNode } from "@api/scraper/dto/node-tree.dto";
import type { DomCapture } from "@api/scraper/dto/dom-capture.dto";

@Injectable()
export class ScraperService implements IScraper {
  constructor(
    private readonly browser: BrowserSession,
    private readonly walker: DomWalker,
    private readonly stylesheets: StylesheetService,
    private readonly productExtractor: ProductExtractor,
    private readonly colorExtractor: ColorExtractor,
    private readonly typographyExtractor: TypographyExtractor,
    private readonly metaExtractor: MetaExtractor,
  ) {}

  async scrape(url: string): Promise<StoreExtract> {
    const slug = slugFor(url);

    const { browser, page, networkLog } = await this.browser.open(url);

    try {
      // Second dismiss — catches popups that re-render after hydration
      await BrowserSession.dismissPopups(page);

      const raw = await this.walker.walk(page);
      const cssBundle = await this.stylesheets.assemble(raw);

      const headScriptUrls = parseHeadScriptUrls(raw.headHtml ?? "");
      const allScriptUrls = [...new Set([...headScriptUrls, ...networkLog.scriptUrls])];

      const nodeTree: NodeTree = {
        version: "2.0" as const,
        source: url,
        capturedAt: new Date().toISOString(),
        root: buildTree(raw),
        cssBundle,
        headHtml: raw.headHtml,
        inlineScripts: raw.inlineScripts,
        scriptUrls: allScriptUrls,
      };

      const [product, colors, typography, meta] = await Promise.all([
        networkLog.productJsonUrl
          ? this.productExtractor.extract(networkLog.productJsonUrl)
          : Promise.resolve(null),
        Promise.resolve(this.colorExtractor.extract(nodeTree)),
        Promise.resolve(this.typographyExtractor.extract(nodeTree)),
        Promise.resolve(this.metaExtractor.extract(nodeTree.headHtml ?? "")),
      ]);

      return {
        source: url,
        slug,
        capturedAt: new Date().toISOString(),
        product,
        nodeTree,
        colors,
        typography,
        meta,
        fontUrls: networkLog.fontUrls,
        imageUrls: networkLog.imageUrls,
      };
    } finally {
      await browser.close();
    }
  }
}

function parseHeadScriptUrls(headHtml: string): string[] {
  const urls: string[] = [];
  const re = /<script[^>]+src="([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(headHtml)) !== null) {
    const src = m[1]!.replace(/&amp;/g, "&");
    urls.push(src.startsWith("//") ? "https:" + src : src);
  }
  return urls;
}

function buildTree(capture: DomCapture): TreeNode {
  function build(id: string): TreeNode {
    const node = capture.nodes[id]!;
    const base = { id: node.id, kind: node.kind } as TreeNode;
    if (node.kind === "text") return { ...base, text: node.text };
    return {
      ...base,
      tag: node.tag,
      attributes: node.attributes,
      rawHtml: node.rawHtml,
      children: (node.children ?? []).map(build),
    };
  }
  return build(capture.root);
}
