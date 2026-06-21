import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CaptureEntity, type CaptureStatus } from "@api/captures/capture.entity";
import type { StoreExtract } from "@api/cloner/models/store-extract.model";

@Injectable()
export class CaptureRepository {
  constructor(
    @InjectRepository(CaptureEntity)
    private readonly repo: Repository<CaptureEntity>
  ) {}

  async save(
    extract: StoreExtract,
    status: CaptureStatus = "ready",
    previewHtml?: string | null
  ): Promise<CaptureEntity> {
    const nodeCount = Object.keys(extract.nodeTree.nodes).length;
    const entity = this.repo.create({
      sourceUrl: extract.source,
      slug: extract.slug,
      status,
      nodeCount,
      capturedAt: new Date(extract.capturedAt),
      storeExtract: extract,
      previewHtml: previewHtml ?? null,
    });
    return this.repo.save(entity);
  }

  async findJson(id: string): Promise<StoreExtract> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException(`capture ${id} not found`);
    return entity.storeExtract as StoreExtract;
  }

  async findPreviewHtml(id: string): Promise<string | null> {
    const entity = await this.repo.findOne({ where: { id }, select: ["id", "previewHtml"] });
    if (!entity) throw new NotFoundException(`capture ${id} not found`);
    return entity.previewHtml;
  }

  async list(): Promise<Pick<CaptureEntity, "id" | "slug" | "status" | "nodeCount" | "capturedAt" | "createdAt">[]> {
    return this.repo.find({
      select: ["id", "slug", "status", "nodeCount", "capturedAt", "createdAt"],
      order: { createdAt: "DESC" },
    });
  }

  async updateStatus(id: string, status: CaptureStatus): Promise<void> {
    await this.repo.update(id, { status });
  }
}
