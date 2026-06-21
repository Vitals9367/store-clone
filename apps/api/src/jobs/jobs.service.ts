import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { CAPTURE_QUEUE } from "@api/jobs/queue.constants";
import type { CaptureJobData } from "@api/jobs/capture.processor";

export interface JobStatus {
  id: string;
  state: string;
  progress: unknown;
  result: unknown;
  failedReason?: string;
}

@Injectable()
export class JobsService {
  constructor(@InjectQueue(CAPTURE_QUEUE) private readonly queue: Queue<CaptureJobData>) {}

  async enqueue(url: string): Promise<{ jobId: string }> {
    const job = await this.queue.add(
      "capture",
      { url },
      { attempts: 1, removeOnComplete: 50, removeOnFail: 50 }
    );
    return { jobId: String(job.id) };
  }

  async status(id: string): Promise<JobStatus> {
    const job = await this.queue.getJob(id);
    if (!job) throw new NotFoundException(`job ${id} not found`);
    return {
      id,
      state: await job.getState(),
      progress: job.progress,
      result: job.returnvalue,
      failedReason: job.failedReason,
    };
  }
}
