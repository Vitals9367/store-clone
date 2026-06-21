import { Injectable } from "@nestjs/common";
import { CaptureService, slugFor } from "../cloner/services/CaptureService";
import { HtmlRenderer } from "../cloner/services/HtmlRenderer";
import { LiquidConverter } from "../cloner/services/LiquidConverter";

export interface PipelineResult {
  slug: string;
  previewUrl: string;
  liquid: { section: string; css: string; template: string };
  nodes: number;
  bindings: number;
}

export type ProgressFn = (percent: number, stage: string) => void | Promise<void>;

/**
 * Drives the full capture -> render -> liquid pipeline, reporting progress at
 * each stage. The cloner services are injected (registered by ClonerModule).
 */
@Injectable()
export class PipelineService {
  constructor(
    private readonly capture: CaptureService,
    private readonly html: HtmlRenderer,
    private readonly liquid: LiquidConverter
  ) {}

  async run(url: string, onProgress: ProgressFn): Promise<PipelineResult> {
    const slug = slugFor(url);

    await onProgress(15, "capturing");
    const doc = await this.capture.capture(url);

    await onProgress(70, "rendering preview");
    this.html.renderFromFile(slug);

    await onProgress(90, "converting to liquid");
    this.liquid.convertFromFile(slug);

    await onProgress(100, "done");

    const bindings = Object.values(doc.nodes).filter((n) => n.binding).length;
    return {
      slug,
      previewUrl: `/files/output/${slug}.html`,
      liquid: {
        section: `/files/theme/sections/${slug}.liquid`,
        css: `/files/theme/assets/${slug}.css`,
        template: `/files/theme/templates/product.${slug}.json`,
      },
      nodes: Object.keys(doc.nodes).length,
      bindings,
    };
  }
}
