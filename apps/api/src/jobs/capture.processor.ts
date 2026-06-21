import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { CAPTURE_QUEUE } from "@api/jobs/queue.constants";
import { ClonerService } from "@api/cloner/cloner.service";
import { LiquidRenderer } from "@api/cloner/preview/liquid.renderer";
import { CaptureRepository } from "@api/captures/capture.repository";

export interface CaptureJobData {
  url: string;
}

// Concurrency capped: each Playwright Chromium is ~300-500MB, so spikes queue.
@Processor(CAPTURE_QUEUE, { concurrency: 2 })
export class CaptureProcessor extends WorkerHost {
  private readonly logger = new Logger(CaptureProcessor.name);

  constructor(
    private readonly cloner: ClonerService,
    private readonly renderer: LiquidRenderer,
    private readonly captures: CaptureRepository
  ) {
    super();
  }

  async process(job: Job<CaptureJobData>): Promise<{ captureId: string }> {
    const { url } = job.data;
    this.logger.log(`capture job ${job.id}: ${url}`);
    const extract = await this.cloner.extractStore(url);
    const previewHtml = await this.renderer.render(extract.nodeTree, extract.product);
    const entity = await this.captures.save(extract, "ready", previewHtml);
    return { captureId: entity.id };
  }
}
