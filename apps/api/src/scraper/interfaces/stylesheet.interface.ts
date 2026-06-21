import type { DomCapture } from "@api/scraper/capture/dom-capture.model";

export interface IStylesheet {
  assemble(raw: DomCapture): Promise<string>;
}
