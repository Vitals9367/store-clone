export interface PipelineResult {
  slug: string;
  previewUrl: string;
  liquid: { section: string; css: string; template: string };
  nodes: number;
  bindings: number;
}

export interface JobStatus {
  id: string;
  state: string;
  progress: { percent?: number; stage?: string } | number | null;
  result: PipelineResult | null;
  failedReason?: string;
}

export async function createJob(url: string): Promise<{ jobId: string }> {
  const res = await fetch("/api/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? "request failed");
  return res.json();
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
