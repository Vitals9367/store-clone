import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { PAGE_CLONE_QUEUE } from "@api/page-clone-jobs/queue.constants";
import { PageCloningService } from "@api/page-clone-jobs/page-cloning.service";

export interface PageCloneJobData {
  url: string;
}

// Concurrency capped: each Playwright Chromium is ~300-500MB, so spikes queue.
@Processor(PAGE_CLONE_QUEUE, { concurrency: 2 })
export class PageCloneProcessor extends WorkerHost {
  private readonly logger = new Logger(PageCloneProcessor.name);

  constructor(private readonly cloning: PageCloningService) {
    super();
  }

  async process(job: Job<PageCloneJobData>): Promise<{ pageCloneId: string }> {
    this.logger.log(`PageCloneJob ${job.id}: ${job.data.url}`);
    return this.cloning.clone(job.data.url);
  }
}
