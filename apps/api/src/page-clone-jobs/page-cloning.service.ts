import { Injectable } from "@nestjs/common";
import { ScraperService } from "@api/scraper/scraper.service";
import { LiquidRenderer } from "@api/renderer/liquid.renderer";
import { PageCloneRepository } from "@api/page-clone-jobs/page-clone.repository";
import type { IPageCloningService } from "@api/page-clone-jobs/interfaces/page-cloning-service.interface";

@Injectable()
export class PageCloningService implements IPageCloningService {
  constructor(
    private readonly scraper: ScraperService,
    private readonly renderer: LiquidRenderer,
    private readonly pageClones: PageCloneRepository
  ) {}

  async clone(url: string): Promise<{ pageCloneId: string }> {
    const extract = await this.scraper.scrape(url);
    const previewHtml = await this.renderer.render(extract.nodeTree, extract.product);
    const entity = await this.pageClones.save(extract, "ready", previewHtml);
    return { pageCloneId: entity.id };
  }
}
