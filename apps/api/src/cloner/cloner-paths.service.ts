import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { join } from "path";
import { type Env } from "@api/config/env.validation";

/**
 * Resolves all generated-artifact paths under a single data root, taken from
 * validated config (CLONER_DATA_DIR) rather than a global env read. Per-slug
 * subdirs (samples/out/output/theme) isolate concurrent jobs.
 */
@Injectable()
export class ClonerPaths {
  readonly root: string;

  constructor(config: ConfigService<Env, true>) {
    this.root = config.get("CLONER_DATA_DIR", { infer: true }) ?? join(process.cwd(), "data");
  }

  sample = (slug: string): string => join(this.root, "samples", `${slug}.json`);
  samplesDir = (): string => join(this.root, "samples");
  assetsDir = (slug: string): string => join(this.root, "out", slug, "assets");
  outDir = (slug: string): string => join(this.root, "out", slug);
  previewHtml = (slug: string): string => join(this.root, "output", `${slug}.html`);
  outputDir = (): string => join(this.root, "output");
  themeDir = (): string => join(this.root, "theme");

  /** Local asset path written into preview HTML/JSON, relative to output/<slug>.html. */
  assetRelPath = (slug: string, fileName: string): string => `../out/${slug}/assets/${fileName}`;
}
