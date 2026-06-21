import type { PageCloneJobStatus } from "@api/page-clones/page-clone-job.service";

export interface IPageCloneJobService {
  enqueue(url: string): Promise<{ id: string }>;
  jobStatus(id: string): Promise<PageCloneJobStatus>;
}
