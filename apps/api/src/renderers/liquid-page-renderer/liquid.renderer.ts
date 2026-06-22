import { Injectable } from "@nestjs/common";
import type { PageData } from "@api/scrapers/dto/page-data.dto";
import type { IPageRenderer } from "@api/renderers/page-renderer.interface";
import { slugFor } from "@api/common/utils/slug.util";
import { escapeHtml } from "@api/common/utils/html.util";
import { RenderException } from "@api/common/exceptions/render.exception";
import {
  PageTemplates,
  BASE_CSS_RESET,
  type PageShellVars,
  type SectionFile,
} from "@api/renderers/liquid-page-renderer/page-templates";
import { nodeToLiquid } from "@api/renderers/liquid-page-renderer/node-to-liquid";
import { rewriteAssetUrls } from "@api/renderers/liquid-page-renderer/asset-rewriter";
import { buildProductContext } from "@api/renderers/liquid-page-renderer/utils/product-context.util";
import { stripHeadBoilerplate } from "@api/renderers/liquid-page-renderer/utils/head-html.util";
import { buildScriptTags } from "@api/renderers/liquid-page-renderer/utils/script-tags.util";

export interface LiquidPage extends SectionFile {
  css: string;
}

@Injectable()
export class LiquidRenderer implements IPageRenderer {
  constructor(private readonly templates: PageTemplates) {}

  async render(pageData: PageData, assetMap: Record<string, string> = {}): Promise<string> {
    const { liquid, css } = this.toLiquidPage(pageData);

    try {
      const sectionHtml = await this.templates.renderSectionPreview(liquid, buildProductContext(pageData.product));
      const html = await this.templates.renderPage(this.buildPageShell(pageData, css, sectionHtml));
      return rewriteAssetUrls(html, assetMap);
    } catch (cause) {
      throw new RenderException(cause);
    }
  }

  toLiquidPage(pageData: PageData): LiquidPage {
    const slug = slugFor(pageData.nodeTree.source);
    const sectionFile = this.templates.buildSectionFile(slug, nodeToLiquid(pageData.nodeTree.root));

    return {
      ...sectionFile,
      css: `${pageData.nodeTree.cssBundle}\n${BASE_CSS_RESET}`,
    };
  }

  private buildPageShell(pageData: PageData, css: string, sectionHtml: string): PageShellVars {
    const { nodeTree, product } = pageData;

    return {
      title: escapeHtml(product?.title ?? slugFor(nodeTree.source)),
      headContent: stripHeadBoilerplate(nodeTree.headHtml ?? ""),
      css,
      sectionHtml,
      scripts: buildScriptTags(nodeTree.scriptUrls ?? [], nodeTree.inlineScripts ?? []),
    };
  }
}
