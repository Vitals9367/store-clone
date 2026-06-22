import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ExtractionPipeline } from "@api/store-clones/extraction-pipeline";
import { StoreCloneEntity, type StoreCloneStatus } from "@api/store-clones/store-clone.entity";
import type { PageData } from "@api/scrapers/dto/page-data.dto";

@Injectable()
export class StoreCloneService {
  constructor(
    private readonly pipeline: ExtractionPipeline,
    @InjectRepository(StoreCloneEntity)
    private readonly repo: Repository<StoreCloneEntity>
  ) {}

  async clone(
    url: string,
    onProgress: (percent: number, stage: string) => Promise<void> = async () => {}
  ): Promise<{ storeCloneId: string }> {
    const { extract, previewHtml } = await this.pipeline.run(url, onProgress);
    await onProgress(92, "saving");
    const entity = await this.saveExtract(extract, "ready", previewHtml);
    return { storeCloneId: entity.id };
  }

  async findExtract(id: string): Promise<PageData> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException(`page clone ${id} not found`);
    return entity.storeExtract as PageData;
  }

  async findPreviewHtml(id: string): Promise<string | null> {
    const entity = await this.repo.findOne({ where: { id }, select: ["id", "previewHtml"] });
    if (!entity) throw new NotFoundException(`page clone ${id} not found`);
    return entity.previewHtml;
  }

  list(): Promise<Pick<StoreCloneEntity, "id" | "slug" | "status" | "nodeCount" | "clonedAt" | "createdAt">[]> {
    return this.repo.find({
      select: ["id", "slug", "status", "nodeCount", "clonedAt", "createdAt"],
      order: { createdAt: "DESC" },
    });
  }

  async updateStatus(id: string, status: StoreCloneStatus): Promise<void> {
    await this.repo.update(id, { status });
  }

  private async saveExtract(
    extract: PageData,
    status: StoreCloneStatus = "ready",
    previewHtml?: string | null
  ): Promise<StoreCloneEntity> {
    const entity = this.repo.create({
      sourceUrl: extract.source,
      slug: extract.slug,
      status,
      clonedAt: new Date(extract.capturedAt),
      storeExtract: extract,
      previewHtml: previewHtml ?? null,
    });
    return this.repo.save(entity);
  }
}
