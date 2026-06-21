import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { PAGE_CLONE_QUEUE } from "@api/page-clones/queue.constants";
import { ScraperService } from "@api/scraper/scraper.service";
import { LiquidRenderer } from "@api/renderer/liquid.renderer";
import { PageCloneRepository } from "@api/page-clones/page-clone.repository";

export interface PageCloneJobData {
  url: string;
}

// Concurrency capped: each Playwright Chromium is ~300-500MB, so spikes queue.
@Processor(PAGE_CLONE_QUEUE, { concurrency: 2 })
export class PageCloneProcessor extends WorkerHost {
  private readonly logger = new Logger(PageCloneProcessor.name);

  constructor(
    private readonly scraper: ScraperService,
    private readonly renderer: LiquidRenderer,
    private readonly pageClones: PageCloneRepository
  ) {
    super();
  }

  async process(job: Job<PageCloneJobData>): Promise<{ pageCloneId: string }> {
    const { url } = job.data;
    this.logger.log(`PageCloneJob ${job.id}: ${url}`);
    const extract = await this.scraper.scrape(url);
    const previewHtml = await this.renderer.render(extract.nodeTree, extract.product);
    const entity = await this.pageClones.save(extract, "ready", previewHtml);
    return { pageCloneId: entity.id };
  }
}
