import type { PageCloneEntity, PageCloneStatus } from "@api/page-clone-jobs/page-clone.entity";
import type { StoreExtract } from "@api/scraper/models/store-extract.model";

export interface IPageCloneRepository {
  save(extract: StoreExtract, status?: PageCloneStatus, previewHtml?: string | null): Promise<PageCloneEntity>;
  findExtract(id: string): Promise<StoreExtract>;
  findPreviewHtml(id: string): Promise<string | null>;
  list(): Promise<Pick<PageCloneEntity, "id" | "slug" | "status" | "nodeCount" | "clonedAt" | "createdAt">[]>;
  updateStatus(id: string, status: PageCloneStatus): Promise<void>;
}
