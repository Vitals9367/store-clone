import type { PageCloneJobStatus } from "@api/page-clone-jobs/page-clone-job.service";

export interface IPageCloneJobService {
  enqueue(url: string): Promise<{ id: string }>;
  jobStatus(id: string): Promise<PageCloneJobStatus>;
}
