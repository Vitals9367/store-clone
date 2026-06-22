export class ScrapingException extends Error {
  constructor(
    message: string,
    public readonly url: string,
    public override readonly cause?: unknown
  ) {
    super(message);
    this.name = "ScrapingException";
  }
}

export class PageNavigationException extends ScrapingException {
  constructor(url: string, cause?: unknown) {
    super(`Failed to load page: ${url}`, url, cause);
    this.name = "PageNavigationException";
  }
}

export class DomCaptureException extends ScrapingException {
  constructor(url: string, cause?: unknown) {
    super(`Failed to capture DOM: ${url}`, url, cause);
    this.name = "DomCaptureException";
  }
}

export class ProductFetchException extends ScrapingException {
  constructor(url: string, cause?: unknown) {
    super(`Failed to fetch product: ${url}`, url, cause);
    this.name = "ProductFetchException";
  }
}
