import { Injectable } from "@nestjs/common";
import { CaptureService } from "../services/CaptureService";
import type { NodeTree } from "../models/node-tree.model";

@Injectable()
export class CaptureFacade {
  constructor(private readonly captureService: CaptureService) {}

  async capture(url: string): Promise<NodeTree> {
    return this.captureService.capture(url);
  }
}
