import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { STORE_CLONE_QUEUE } from "@api/store-clones/queue.constants";
import { StoreCloneService } from "@api/store-clones/store-clone.service";
import { ScrapingException } from "@api/common/exceptions/scraping.exception";
import { RenderException } from "@api/common/exceptions/render.exception";

export interface StoreCloneJobData {
  url: string;
}

// Concurrency capped: each Playwright Chromium is ~300-500MB, so spikes queue.
@Processor(STORE_CLONE_QUEUE, { concurrency: 2 })
export class StoreCloneProcessor extends WorkerHost {
  private readonly logger = new Logger(StoreCloneProcessor.name);

  constructor(private readonly cloning: StoreCloneService) {
    super();
  }

  async process(job: Job<StoreCloneJobData>): Promise<{ storeCloneId: string }> {
    const { url } = job.data;
    this.logger.log(`StoreCloneJob ${job.id}: ${url}`);

    try {
      return await this.cloning.clone(url, (percent, stage) =>
        job.updateProgress({ percent, stage })
      );
    } catch (error) {
      switch (true) {
        case error instanceof ScrapingException:
          this.logger.error(`${error.name} for ${error.url}: ${error.message}`, error.cause);
          break;
        case error instanceof RenderException:
          this.logger.error(`RenderException for job ${job.id} (${url}): ${error.message}`, error.cause);
          break;
        default:
          this.logger.error(`Unexpected error for ${url}`, error);
      }
      throw error;
    }
  }
}
