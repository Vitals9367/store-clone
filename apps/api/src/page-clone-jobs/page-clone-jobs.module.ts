import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScraperModule } from "@api/scraper/scraper.module";
import { RendererModule } from "@api/renderer/renderer.module";
import { PAGE_CLONE_QUEUE } from "@api/page-clone-jobs/queue.constants";
import { PageCloneEntity } from "@api/page-clone-jobs/page-clone.entity";
import { PageCloneRepository } from "@api/page-clone-jobs/page-clone.repository";
import { PageCloningService } from "@api/page-clone-jobs/page-cloning.service";
import { PageCloneProcessor } from "@api/page-clone-jobs/page-clone.processor";
import { PageCloneJobService } from "@api/page-clone-jobs/page-clone-job.service";
import { PageCloneJobsController } from "@api/page-clone-jobs/page-clone-jobs.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([PageCloneEntity]),
    BullModule.registerQueue({ name: PAGE_CLONE_QUEUE }),
    ScraperModule,
    RendererModule,
  ],
  controllers: [PageCloneJobsController],
  providers: [PageCloneRepository, PageCloningService, PageCloneProcessor, PageCloneJobService],
  exports: [PageCloneRepository],
})
export class PageCloneJobsModule {}
