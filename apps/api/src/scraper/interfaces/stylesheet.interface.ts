import type { DomCapture } from "@api/scraper/dto/dom-capture.dto";

export interface IStylesheet {
  assemble(raw: DomCapture): Promise<string>;
}
