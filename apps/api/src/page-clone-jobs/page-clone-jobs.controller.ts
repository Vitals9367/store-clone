import {
  Body,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Post,
  Sse,
  BadRequestException,
  type MessageEvent,
} from "@nestjs/common";
import { Observable, interval, from, switchMap, map, takeWhile, distinctUntilChanged } from "rxjs";
import { PageCloneJobService } from "@api/page-clone-jobs/page-clone-job.service";
import { PageCloneRepository } from "@api/page-clone-jobs/page-clone.repository";
import { LiquidConverter } from "@api/renderer/liquid.converter";
import { CreatePageCloneDto } from "@api/page-clone-jobs/dto/create-page-clone.dto";

const TERMINAL_STATES = new Set(["completed", "failed"]);

@Controller("page-clone-jobs")
export class PageCloneJobsController {
  constructor(
    private readonly pageCloneService: PageCloneJobService,
    private readonly pageClones: PageCloneRepository,
    private readonly liquidConverter: LiquidConverter
  ) {}

  @Post()
  async create(@Body() dto: CreatePageCloneDto): Promise<{ id: string }> {
    if (!dto?.url || !/^https?:\/\//.test(dto.url)) {
      throw new BadRequestException("a valid http(s) url is required");
    }
    return this.pageCloneService.enqueue(dto.url);
  }

  @Get(":id/stream")
  @Sse(":id/stream")
  stream(@Param("id") id: string): Observable<MessageEvent> {
    let lastEmitted = false;
    return interval(500).pipe(
      switchMap(() => from(this.pageCloneService.jobStatus(id))),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      takeWhile((s) => {
        if (lastEmitted) return false;
        if (TERMINAL_STATES.has(s.state)) lastEmitted = true;
        return true;
      }),
      map((s) => ({ data: s }) as MessageEvent)
    );
  }

  @Get()
  list() {
    return this.pageClones.list();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.pageClones.findExtract(id);
  }

  @Get(":id/preview")
  @Header("Content-Type", "text/html")
  async preview(@Param("id") id: string): Promise<string> {
    const html = await this.pageClones.findPreviewHtml(id);
    if (!html) throw new NotFoundException(`preview not found for page clone ${id}`);
    return html;
  }

  @Get(":id/liquid")
  async liquid(@Param("id") id: string): Promise<{ liquid: string; css: string; template: string }> {
    const extract = await this.pageClones.findExtract(id);
    return this.liquidConverter.convert(extract.nodeTree);
  }
}
