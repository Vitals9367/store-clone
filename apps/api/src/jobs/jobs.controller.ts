import { Body, Controller, Get, Param, Post, Sse, BadRequestException, MessageEvent } from "@nestjs/common";
import { Observable, interval, from, switchMap, map, takeWhile, distinctUntilChanged } from "rxjs";
import { JobsService, type JobStatus } from "@api/jobs/jobs.service";
import { CreateJobDto } from "@api/jobs/dto/create-job.dto";

const TERMINAL = new Set(["completed", "failed"]);

@Controller("jobs")
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Post()
  async create(@Body() dto: CreateJobDto): Promise<{ jobId: string }> {
    if (!dto?.url || !/^https?:\/\//.test(dto.url)) {
      throw new BadRequestException("a valid http(s) url is required");
    }
    return this.jobs.enqueue(dto.url);
  }

  @Get(":id")
  status(@Param("id") id: string): Promise<JobStatus> {
    return this.jobs.status(id);
  }

  /** Poll the job every 500ms and stream status until it reaches a terminal state. */
  @Sse(":id/stream")
  stream(@Param("id") id: string): Observable<MessageEvent> {
    let lastEmitted = false;
    return interval(500).pipe(
      switchMap(() => from(this.jobs.status(id))),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      takeWhile((s) => {
        if (lastEmitted) return false;
        if (TERMINAL.has(s.state)) lastEmitted = true; // emit this terminal one, then stop
        return true;
      }),
      map((s) => ({ data: s }) as MessageEvent)
    );
  }
}
