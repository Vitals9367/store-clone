import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CaptureEntity } from "@api/captures/capture.entity";
import { CaptureRepository } from "@api/captures/capture.repository";
import { CapturesController } from "@api/captures/captures.controller";
import { ClonerModule } from "@api/cloner/cloner.module";

@Module({
  imports: [TypeOrmModule.forFeature([CaptureEntity]), ClonerModule],
  controllers: [CapturesController],
  providers: [CaptureRepository],
  exports: [CaptureRepository],
})
export class CapturesModule {}
