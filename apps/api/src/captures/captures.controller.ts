import { Controller, Get, Param } from "@nestjs/common";
import { CaptureRepository } from "./capture.repository";

@Controller("captures")
export class CapturesController {
  constructor(private readonly captures: CaptureRepository) {}

  @Get()
  list() {
    return this.captures.list();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.captures.findJson(id);
  }
}
