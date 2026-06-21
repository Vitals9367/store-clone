import type { OpenedPage } from "@api/scraper/capture/browser.session";

export interface IBrowserSession {
  open(url: string): Promise<OpenedPage>;
}
