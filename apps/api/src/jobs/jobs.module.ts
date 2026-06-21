import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ClonerModule } from "../cloner/cloner.module";
import { CapturesModule } from "../captures/captures.module";
import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";
import { CaptureProcessor } from "./capture.processor";
import { PipelineService } from "./pipeline.service";
import { CAPTURE_QUEUE } from "./queue.constants";

@Module({
  imports: [BullModule.registerQueue({ name: CAPTURE_QUEUE }), ClonerModule, CapturesModule],
  controllers: [JobsController],
  providers: [JobsService, CaptureProcessor, PipelineService],
})
export class JobsModule {}
