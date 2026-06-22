import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { STORE_CLONE_QUEUE } from "@api/store-clones/queue.constants";
import type { StoreCloneJobData } from "@api/store-clones/store-clone.processor";
export interface StoreCloneJobStatus {
  id: string;
  state: string;
  progress: unknown;
  result: unknown;
  failedReason?: string;
}

@Injectable()
export class StoreCloneJobService {
  constructor(@InjectQueue(STORE_CLONE_QUEUE) private readonly queue: Queue<StoreCloneJobData>) {}

  async enqueue(url: string): Promise<{ id: string }> {
    const job = await this.queue.add(
      "page-clone",
      { url },
      { attempts: 1, removeOnComplete: 50, removeOnFail: 50 }
    );
    return { id: String(job.id) };
  }

  async jobStatus(id: string): Promise<StoreCloneJobStatus> {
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
