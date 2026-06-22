import { Injectable } from "@nestjs/common";
import { Liquid } from "liquidjs";
import { LIQUID_SCHEMA_BLOCK_REGEX, LIQUID_STYLESHEET_TAG_REGEX } from "@api/common/regex";

export const BASE_CSS_RESET = "html,body{margin:0}*,*::before,*::after{box-sizing:border-box}";

const SECTION_NAME_MAX = 25;

export interface PageShellVars {
  title: string;
  headContent: string;
  css: string;
  sectionHtml: string;
  scripts: string;
}

export interface SectionFile {
  liquid: string;
  template: string;
}

const PAGE_SHELL = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ title }}</title>
{{ headContent }}
<style>
{{ css }}
</style>
</head>
<body>
{{ sectionHtml }}
{{ scripts }}
</body>
</html>`;

@Injectable()
export class PageTemplates {
  private readonly engine = new Liquid({ strictVariables: false, strictFilters: false });

  renderPage(vars: PageShellVars): Promise<string> {
    return this.engine.parseAndRender(PAGE_SHELL, { ...vars });
  }

  renderSectionPreview(sectionLiquid: string, productContext: object): Promise<string> {
    const preview = sectionLiquid
      .replace(LIQUID_SCHEMA_BLOCK_REGEX, "")
      .replace(LIQUID_STYLESHEET_TAG_REGEX, "");
    return this.engine.parseAndRender(preview, { product: productContext });
  }

  buildSectionFile(slug: string, body: string): SectionFile {
    return {
      liquid: this.buildSectionLiquid(slug, body),
      template: this.buildTemplateJson(slug),
    };
  }

  private buildSectionLiquid(slug: string, body: string): string {
    const blocks = [
      this.stylesheetTag(slug),
      `<div class="cloned-page">\n${body}\n</div>`,
      this.schemaBlock(slug),
    ];
    return blocks.join("\n\n") + "\n";
  }

  private stylesheetTag(slug: string): string {
    return `{{ '${slug}.css' | asset_url | stylesheet_tag }}`;
  }

  private schemaBlock(slug: string): string {
    const schema = {
      name: slug.slice(0, SECTION_NAME_MAX),
      settings: [],
      presets: [{ name: `Cloned ${slug}`.slice(0, SECTION_NAME_MAX) }],
    };
    return `{% schema %}\n${JSON.stringify(schema, null, 2)}\n{% endschema %}`;
  }

  private buildTemplateJson(slug: string): string {
    return JSON.stringify({ sections: { main: { type: slug } }, order: ["main"] }, null, 2);
  }
}
