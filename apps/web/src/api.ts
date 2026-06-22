export interface ColorToken {
  name: string;
  hex: string;
  role?: string;
}

export interface Typography {
  headingFamily?: string;
  bodyFamily?: string;
  baseSize?: string;
  weights?: string[];
  stacks?: Record<string, string>;
}

export interface PageMeta {
  title?: string;
  description?: string;
  canonical?: string;
  favicon?: string;
  ogTitle?: string;
  ogImage?: string;
}

export interface ProductData {
  title: string | null;
  vendor: string | null;
  price: string | null;
  featuredImage: string | null;
  images: string[];
  options: { name: string; values: string[] }[];
}

export interface PageData {
  source: string;
  slug: string;
  capturedAt: string;
  product: ProductData | null;
  nodeTree: {
    version: string;
    source: string;
    capturedAt: string;
    cssBundle: string;
    inlineScripts: string[];
    scriptUrls: string[];
  };
  colors: ColorToken[];
  typography: Typography;
  meta: PageMeta;
  fontUrls: string[];
  imageUrls: string[];
}

export interface JobStatus {
  id: string;
  state: string;
  progress: { percent?: number; stage?: string } | number | null;
  result: { storeCloneId: string } | null;
  failedReason?: string;
}

export async function createJob(url: string): Promise<{ id: string }> {
  const res = await fetch("/api/store-clone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? "request failed");
  }
  return res.json() as Promise<{ id: string }>;
}

export async function fetchPageData(storeCloneId: string): Promise<PageData> {
  const res = await fetch(`/api/store-clone/${storeCloneId}`);
  if (!res.ok) throw new Error(`store clone ${storeCloneId} not found`);
  return res.json() as Promise<PageData>;
}

export function streamJob(jobId: string, onStatus: (s: JobStatus) => void): () => void {
  const es = new EventSource(`/api/store-clone/${jobId}/stream`);
  es.onmessage = (e) => {
    const status = JSON.parse(e.data) as JobStatus;
    onStatus(status);
    if (status.state === "completed" || status.state === "failed") es.close();
  };
  es.onerror = () => es.close();
  return () => es.close();
}
