import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createJob } from "@web/api";

const SAMPLE_STORES = [
  { label: "Quasi", url: "https://officialquasi.com/products/bio-collagen-mask" },
  { label: "Mellow Sleep", url: "https://mellowsleep.com/products/cloud-alignment-pillow" },
  { label: "Bleame", url: "https://bleame.com/products/crystal-hair-eraser" },
];

export function HomePage() {
  const navigate = useNavigate();
  const [url, setUrl] = useState(SAMPLE_STORES[0]!.url);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!url.trim()) return;
    setBusy(true);
    setError("");
    try {
      const { id } = await createJob(url.trim());
      navigate(`/jobs/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <main style={S.main}>
      <h1 style={S.h1}>Clone.Store</h1>
      <p style={S.sub}>Paste a Shopify product URL to capture its structure and design tokens.</p>

      <div style={S.row}>
        <input
          style={S.input}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://store.com/products/handle"
          disabled={busy}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button style={S.btn} onClick={submit} disabled={busy || !url.trim()}>
          {busy ? "Starting…" : "Extract"}
        </button>
      </div>

      <div style={S.samples}>
        <span style={S.samplesLabel}>Try:</span>
        {SAMPLE_STORES.map((store) => (
          <button
            key={store.url}
            style={S.sampleBtn}
            onClick={() => setUrl(store.url)}
            disabled={busy}
            title={store.url}
          >
            {store.label}
          </button>
        ))}
      </div>

      {error && <p style={S.error}>Error: {error}</p>}
    </main>
  );
}

const S: Record<string, React.CSSProperties> = {
  main: {
    maxWidth: 680,
    margin: "120px auto",
    padding: "0 20px",
    fontFamily: "-apple-system, system-ui, sans-serif",
    color: "#1a1a1a",
  },
  h1: { fontSize: 28, margin: "0 0 8px", fontWeight: 700 },
  sub: { color: "#666", margin: "0 0 32px", fontSize: 15 },
  row: { display: "flex", gap: 8 },
  input: {
    flex: 1,
    padding: "12px 14px",
    fontSize: 14,
    border: "1px solid #ddd",
    borderRadius: 8,
    outline: "none",
  },
  btn: {
    padding: "12px 22px",
    fontSize: 14,
    fontWeight: 600,
    color: "#fff",
    background: "#5a52a0",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  error: { color: "#c0392b", marginTop: 16, fontSize: 14 },
  samples: { display: "flex", alignItems: "center", gap: 8, marginTop: 14, flexWrap: "wrap" },
  samplesLabel: { color: "#999", fontSize: 13 },
  sampleBtn: {
    padding: "6px 12px",
    fontSize: 13,
    fontWeight: 500,
    color: "#5a52a0",
    background: "#f3f2fa",
    border: "1px solid #e3e0f2",
    borderRadius: 6,
    cursor: "pointer",
  },
};
