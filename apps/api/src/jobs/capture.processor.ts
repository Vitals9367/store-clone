import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { CAPTURE_QUEUE } from "./queue.constants";
import { PipelineService, type PipelineResult } from "./pipeline.service";

export interface CaptureJobData {
  url: string;
}

/**
 * Runs the capture pipeline as a BullMQ job. Concurrency is capped low — each
 * Playwright Chromium is ~300-500MB, so a spike must queue, not fork browsers.
 */
@Processor(CAPTURE_QUEUE, { concurrency: 2 })
export class CaptureProcessor extends WorkerHost {
  private readonly logger = new Logger(CaptureProcessor.name);

  constructor(private readonly pipeline: PipelineService) {
    super();
  }

  async process(job: Job<CaptureJobData>): Promise<PipelineResult> {
    this.logger.log(`capture job ${job.id}: ${job.data.url}`);
    return this.pipeline.run(job.data.url, (percent, stage) =>
      job.updateProgress({ percent, stage })
    );
  }
}
