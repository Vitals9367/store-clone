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
import { StoreCloneJobService } from "@api/store-clones/store-clone-job.service";
import { StoreCloneService } from "@api/store-clones/store-clone.service";
import { LiquidRenderer } from "@api/renderers/liquid-page-renderer/liquid.renderer";
import { CreateStoreCloneDto } from "@api/store-clones/dto/create-store-clone.dto";
import { URL_HTTPS_REGEX } from "@api/common/regex";

const TERMINAL_STATES = new Set(["completed", "failed"]);

@Controller("store-clone")
export class StoreCloneController {
  constructor(
    private readonly storeCloneJobService: StoreCloneJobService,
    private readonly cloning: StoreCloneService,
    private readonly liquidRenderer: LiquidRenderer
  ) {}

  @Post()
  async create(@Body() dto: CreateStoreCloneDto): Promise<{ id: string }> {
    if (!dto?.url || !URL_HTTPS_REGEX.test(dto.url)) {
      throw new BadRequestException("a valid http(s) url is required");
    }
    return this.storeCloneJobService.enqueue(dto.url);
  }

  @Get(":id/stream")
  @Sse(":id/stream")
  stream(@Param("id") id: string): Observable<MessageEvent> {
    let lastEmitted = false;
    return interval(500).pipe(
      switchMap(() => from(this.storeCloneJobService.jobStatus(id))),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      takeWhile(s => {
        if (lastEmitted) return false;
        if (TERMINAL_STATES.has(s.state)) lastEmitted = true;
        return true;
      }),
      map(s => ({ data: s }) as MessageEvent)
    );
  }

  @Get()
  list() {
    return this.cloning.list();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.cloning.findExtract(id);
  }

  @Get(":id/preview")
  @Header("Content-Type", "text/html")
  async preview(@Param("id") id: string): Promise<string> {
    const html = await this.cloning.findPreviewHtml(id);
    if (!html) throw new NotFoundException(`preview not found for store clone ${id}`);
    return html;
  }

  @Get(":id/liquid")
  async liquid(
    @Param("id") id: string
  ): Promise<{ liquid: string; css: string; template: string }> {
    const extract = await this.cloning.findExtract(id);
    return this.liquidRenderer.toLiquidPage(extract);
  }
}
