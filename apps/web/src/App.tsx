import { useState } from "react";
import { createJob, streamJob, type JobStatus, type PipelineResult } from "./api.js";

export function App() {
  const [url, setUrl] = useState("https://bleame.com/products/crystal-hair-eraser");
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<PipelineResult | null>(null);

  async function submit() {
    setBusy(true); setError(""); setResult(null); setPercent(0); setStage("queued");
    try {
      const { jobId } = await createJob(url.trim());
      streamJob(jobId, (s: JobStatus) => {
        const p = typeof s.progress === "object" && s.progress ? s.progress : null;
        if (p?.percent != null) setPercent(p.percent);
        if (p?.stage) setStage(p.stage);
        if (s.state === "completed" && s.result) { setResult(s.result); setBusy(false); setPercent(100); setStage("done"); }
        if (s.state === "failed") { setError(s.failedReason ?? "job failed"); setBusy(false); }
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <main style={S.main}>
      <h1 style={S.h1}>Clone.Store — Page Cloner</h1>
      <p style={S.sub}>Paste a Shopify product URL. We capture it and generate a Liquid section.</p>

      <div style={S.row}>
        <input
          style={S.input}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://store.com/products/handle"
          disabled={busy}
        />
        <button style={S.btn} onClick={submit} disabled={busy || !url.trim()}>
          {busy ? "Cloning…" : "Clone"}
        </button>
      </div>

      {(busy || percent > 0) && (
        <div style={S.progressWrap}>
          <div style={{ ...S.progressBar, width: `${percent}%` }} />
          <span style={S.stage}>{stage} · {percent}%</span>
        </div>
      )}

      {error && <p style={S.error}>⚠ {error}</p>}

      {result && (
        <div style={S.result}>
          <h2 style={S.h2}>Done — {result.nodes} nodes, {result.bindings} product bindings</h2>
          <a style={S.link} href={result.previewUrl} target="_blank" rel="noreferrer">Open preview ↗</a>
          <div style={S.downloads}>
            <a style={S.dl} href={result.liquid.section} download>section.liquid</a>
            <a style={S.dl} href={result.liquid.css} download>styles.css</a>
            <a style={S.dl} href={result.liquid.template} download>template.json</a>
          </div>
        </div>
      )}
    </main>
  );
}

const S: Record<string, React.CSSProperties> = {
  main: { maxWidth: 680, margin: "60px auto", padding: "0 20px", fontFamily: "-apple-system, system-ui, sans-serif", color: "#1a1a1a" },
  h1: { fontSize: 28, margin: "0 0 8px" },
  sub: { color: "#666", margin: "0 0 28px" },
  row: { display: "flex", gap: 8 },
  input: { flex: 1, padding: "12px 14px", fontSize: 15, border: "1px solid #ddd", borderRadius: 8, outline: "none" },
  btn: { padding: "12px 22px", fontSize: 15, fontWeight: 600, color: "#fff", background: "#5a52a0", border: "none", borderRadius: 8, cursor: "pointer" },
  progressWrap: { position: "relative", height: 28, background: "#f0f0f0", borderRadius: 8, marginTop: 24, overflow: "hidden" },
  progressBar: { height: "100%", background: "#5a52a0", transition: "width 0.3s ease" },
  stage: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, color: "#333" },
  error: { color: "#c0392b", marginTop: 20 },
  result: { marginTop: 32, padding: 24, border: "1px solid #eee", borderRadius: 12, background: "#fafafa" },
  h2: { fontSize: 16, margin: "0 0 16px" },
  link: { display: "inline-block", fontSize: 15, fontWeight: 600, color: "#5a52a0", marginBottom: 16 },
  downloads: { display: "flex", gap: 10, flexWrap: "wrap" },
  dl: { fontSize: 13, padding: "8px 14px", background: "#fff", border: "1px solid #ddd", borderRadius: 6, textDecoration: "none", color: "#333" },
};
