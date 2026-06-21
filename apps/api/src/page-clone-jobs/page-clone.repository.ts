import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PageCloneEntity, type PageCloneStatus } from "@api/page-clone-jobs/page-clone.entity";
import type { StoreExtract } from "@api/scraper/models/store-extract.model";
import type { IPageCloneRepository } from "@api/page-clone-jobs/interfaces/page-clone-repository.interface";

@Injectable()
export class PageCloneRepository implements IPageCloneRepository {
  constructor(
    @InjectRepository(PageCloneEntity)
    private readonly repo: Repository<PageCloneEntity>
  ) {}

  async save(
    extract: StoreExtract,
    status: PageCloneStatus = "ready",
    previewHtml?: string | null
  ): Promise<PageCloneEntity> {
    const nodeCount = Object.keys(extract.nodeTree.nodes).length;
    const entity = this.repo.create({
      sourceUrl: extract.source,
      slug: extract.slug,
      status,
      nodeCount,
      clonedAt: new Date(extract.capturedAt),
      storeExtract: extract,
      previewHtml: previewHtml ?? null,
    });
    return this.repo.save(entity);
  }

  async findExtract(id: string): Promise<StoreExtract> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException(`page clone ${id} not found`);
    return entity.storeExtract as StoreExtract;
  }

  async findPreviewHtml(id: string): Promise<string | null> {
    const entity = await this.repo.findOne({ where: { id }, select: ["id", "previewHtml"] });
    if (!entity) throw new NotFoundException(`page clone ${id} not found`);
    return entity.previewHtml;
  }

  async list(): Promise<
    Pick<PageCloneEntity, "id" | "slug" | "status" | "nodeCount" | "clonedAt" | "createdAt">[]
  > {
    return this.repo.find({
      select: ["id", "slug", "status", "nodeCount", "clonedAt", "createdAt"],
      order: { createdAt: "DESC" },
    });
  }

  async updateStatus(id: string, status: PageCloneStatus): Promise<void> {
    await this.repo.update(id, { status });
  }
}
