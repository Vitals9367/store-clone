import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PAGE_CLONE_QUEUE } from "@api/page-clone-jobs/queue.constants";
import type { PageCloneJobData } from "@api/page-clone-jobs/page-clone.processor";
import type { IPageCloneJobService } from "@api/page-clone-jobs/interfaces/page-clone-job-service.interface";

export interface PageCloneJobStatus {
  id: string;
  state: string;
  progress: unknown;
  result: unknown;
  failedReason?: string;
}

@Injectable()
export class PageCloneJobService implements IPageCloneJobService {
  constructor(@InjectQueue(PAGE_CLONE_QUEUE) private readonly queue: Queue<PageCloneJobData>) {}

  async enqueue(url: string): Promise<{ id: string }> {
    const job = await this.queue.add(
      "page-clone",
      { url },
      { attempts: 1, removeOnComplete: 50, removeOnFail: 50 }
    );
    return { id: String(job.id) };
  }

  async jobStatus(id: string): Promise<PageCloneJobStatus> {
    const job = await this.queue.getJob(id);
    if (!job) throw new NotFoundException(`page clone job ${id} not found`);
    return {
      id,
      state: await job.getState(),
      progress: job.progress,
      result: job.returnvalue,
      failedReason: job.failedReason,
    };
  }
}
