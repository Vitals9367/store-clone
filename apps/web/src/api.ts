/** Minimal types mirroring what the API actually returns. */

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

export interface NodeTree {
  root: string;
  nodes: Record<string, unknown>;
  cssBundle?: string;
  fonts?: unknown[];
  assets?: Record<string, unknown>;
  widgets?: unknown[];
}

/** The full StoreExtract delivered by GET /captures/:id */
export interface StoreExtract {
  source: string;
  slug: string;
  capturedAt: string;
  product: ProductData | null;
  nodeTree: NodeTree;
  /** Present once slice/01 lands */
  colors?: ColorToken[];
  /** Present once slice/02 lands */
  typography?: Typography;
  /** Present once slice/02 lands */
  meta?: PageMeta;
}

/** Job result from BullMQ — returnvalue of CaptureProcessor.process() */
export interface JobResult {
  captureId: string;
}

export interface JobStatus {
  id: string;
  state: string;
  progress: { percent?: number; stage?: string } | number | null;
  result: JobResult | null;
  failedReason?: string;
}

export async function createJob(url: string): Promise<{ jobId: string }> {
  const res = await fetch("/api/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(body.message ?? "request failed");
  }
  return res.json() as Promise<{ jobId: string }>;
}

export async function fetchCapture(captureId: string): Promise<StoreExtract> {
  const res = await fetch(`/api/captures/${captureId}`);
  if (!res.ok) throw new Error(`capture ${captureId} not found`);
  return res.json() as Promise<StoreExtract>;
}

/** Subscribe to a job's SSE stream. Returns an unsubscribe fn. */
export function streamJob(jobId: string, onStatus: (s: JobStatus) => void): () => void {
  const es = new EventSource(`/api/jobs/${jobId}/stream`);
  es.onmessage = (e) => {
    const status = JSON.parse(e.data) as JobStatus;
    onStatus(status);
    if (status.state === "completed" || status.state === "failed") es.close();
  };
  es.onerror = () => es.close();
  return () => es.close();
}
