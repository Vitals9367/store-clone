import type { PageCloneJobStatus } from "@api/page-clones/page-clone.service";

export interface IPageCloneService {
  enqueue(url: string): Promise<{ id: string }>;
  jobStatus(id: string): Promise<PageCloneJobStatus>;
}
