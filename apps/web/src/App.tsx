import { useState } from "react";
import {
  createJob,
  fetchCapture,
  streamJob,
  type JobStatus,
  type StoreExtract,
  type ColorToken,
  type Typography,
  type PageMeta,
} from "./api.js";

export function App() {
  const [url, setUrl] = useState("https://bleame.com/products/crystal-hair-eraser");
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [extract, setExtract] = useState<StoreExtract | null>(null);
  const [captureId, setCaptureId] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError("");
    setExtract(null);
    setCaptureId(null);
    setPercent(0);
    setStage("queued");
    try {
      const { jobId } = await createJob(url.trim());
      streamJob(jobId, async (s: JobStatus) => {
        const p = typeof s.progress === "object" && s.progress ? s.progress : null;
        if (p?.percent != null) setPercent(p.percent);
        if (p?.stage) setStage(p.stage);
        if (s.state === "completed" && s.result) {
          setPercent(100);
          setStage("done");
          setCaptureId(s.result.captureId);
          try {
            const data = await fetchCapture(s.result.captureId);
            setExtract(data);
          } catch (fetchErr) {
            setError(fetchErr instanceof Error ? fetchErr.message : String(fetchErr));
          }
          setBusy(false);
        }
        if (s.state === "failed") {
          setError(s.failedReason ?? "job failed");
          setBusy(false);
        }
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <main style={S.main}>
      <h1 style={S.h1}>Clone.Store — Store Extract</h1>
      <p style={S.sub}>
        Paste a Shopify product URL. We capture its structure and extract design
        tokens.
      </p>

      <div style={S.row}>
        <input
          style={S.input}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://store.com/products/handle"
          disabled={busy}
        />
        <button
          style={S.btn}
          onClick={submit}
          disabled={busy || !url.trim()}
        >
          {busy ? "Extracting…" : "Extract"}
        </button>
      </div>

      {(busy || percent > 0) && (
        <div style={S.progressWrap}>
          <div style={{ ...S.progressBar, width: `${percent}%` }} />
          <span style={S.stage}>
            {stage} · {percent}%
          </span>
        </div>
      )}

      {error && <p style={S.error}>Error: {error}</p>}

      {extract && captureId && (
        <StoreExtractView extract={extract} captureId={captureId} />
      )}
    </main>
  );
}

function StoreExtractView({
  extract,
  captureId,
}: {
  extract: StoreExtract;
  captureId: string;
}) {
  const nodeCount = Object.keys(extract.nodeTree.nodes).length;

  return (
    <div style={S.result}>
      {/* Header */}
      <div style={S.resultHeader}>
        <h2 style={S.h2}>Extract complete</h2>
        <a
          style={S.previewLink}
          href={`/api/captures/${captureId}/preview`}
          target="_blank"
          rel="noreferrer"
        >
          Open Page Preview →
        </a>
      </div>

      {/* Source info */}
      <Section title="Source">
        <KV label="URL" value={extract.source} />
        <KV label="Slug" value={extract.slug} />
        <KV label="Captured at" value={new Date(extract.capturedAt).toLocaleString()} />
        <KV label="Node tree" value={`${nodeCount} nodes`} />
      </Section>

      {/* Product */}
      {extract.product && <ProductSection product={extract.product} />}

      {/* Colors — defensive: only if slice/01 has landed */}
      {extract.colors && extract.colors.length > 0 && (
        <ColorsSection colors={extract.colors} />
      )}

      {/* Typography — defensive: only if slice/02 has landed */}
      {extract.typography && <TypographySection typography={extract.typography} />}

      {/* Meta — defensive: only if slice/02 has landed */}
      {extract.meta && <MetaSection meta={extract.meta} />}

      {/* Node Tree summary */}
      <NodeTreeSection nodeTree={extract.nodeTree} />
    </div>
  );
}

function ProductSection({ product }: { product: NonNullable<StoreExtract["product"]> }) {
  return (
    <Section title="Product">
      {product.title && <KV label="Title" value={product.title} />}
      {product.vendor && <KV label="Vendor" value={product.vendor} />}
      {product.price && <KV label="Price" value={product.price} />}
      {product.options.map((opt) => (
        <KV
          key={opt.name}
          label={opt.name}
          value={opt.values.join(", ")}
        />
      ))}
      {product.featuredImage && (
        <div style={{ marginTop: 8 }}>
          <img
            src={product.featuredImage}
            alt={product.title ?? "product"}
            style={{ maxWidth: 180, borderRadius: 6, border: "1px solid #eee" }}
          />
        </div>
      )}
    </Section>
  );
}

function ColorsSection({ colors }: { colors: ColorToken[] }) {
  return (
    <Section title={`Colors (${colors.length})`}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
        {colors.map((c, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                background: c.hex,
                border: "1px solid #ddd",
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 12, color: "#555" }}>
              {c.name} {c.hex}
              {c.role ? ` (${c.role})` : ""}
            </span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function TypographySection({ typography }: { typography: Typography }) {
  return (
    <Section title="Typography">
      {typography.headingFamily && (
        <KV label="Heading family" value={typography.headingFamily} />
      )}
      {typography.bodyFamily && (
        <KV label="Body family" value={typography.bodyFamily} />
      )}
      {typography.baseSize && (
        <KV label="Base size" value={typography.baseSize} />
      )}
      {typography.weights && typography.weights.length > 0 && (
        <KV label="Weights" value={typography.weights.join(", ")} />
      )}
    </Section>
  );
}

function MetaSection({ meta }: { meta: PageMeta }) {
  return (
    <Section title="Page Meta">
      {meta.title && <KV label="Title" value={meta.title} />}
      {meta.description && <KV label="Description" value={meta.description} />}
      {meta.canonical && <KV label="Canonical" value={meta.canonical} />}
      {meta.ogTitle && <KV label="OG title" value={meta.ogTitle} />}
      {meta.ogImage && (
        <div style={{ marginTop: 8 }}>
          <img
            src={meta.ogImage}
            alt="OG image"
            style={{ maxWidth: 200, borderRadius: 4, border: "1px solid #eee" }}
          />
        </div>
      )}
    </Section>
  );
}

function NodeTreeSection({ nodeTree }: { nodeTree: StoreExtract["nodeTree"] }) {
  const nodeCount = Object.keys(nodeTree.nodes).length;
  const fontCount = nodeTree.fonts?.length ?? 0;
  const assetCount = Object.keys(nodeTree.assets ?? {}).length;
  const widgetCount = nodeTree.widgets?.length ?? 0;
  const cssBundleSize = nodeTree.cssBundle
    ? `${(nodeTree.cssBundle.length / 1024).toFixed(1)} KB`
    : "none";

  return (
    <Section title="Node Tree">
      <KV label="Root" value={nodeTree.root} />
      <KV label="Total nodes" value={String(nodeCount)} />
      <KV label="CSS bundle" value={cssBundleSize} />
      <KV label="Fonts" value={String(fontCount)} />
      <KV label="Assets" value={String(assetCount)} />
      <KV label="Widgets" value={String(widgetCount)} />
    </Section>
  );
}

/* --- Utility components --- */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={S.section}>
      <h3 style={S.h3}>{title}</h3>
      {children}
    </div>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div style={S.kv}>
      <span style={S.kvLabel}>{label}</span>
      <span style={S.kvValue}>{value}</span>
    </div>
  );
}

/* --- Styles --- */

const S: Record<string, React.CSSProperties> = {
  main: {
    maxWidth: 720,
    margin: "60px auto",
    padding: "0 20px",
    fontFamily: "-apple-system, system-ui, sans-serif",
    color: "#1a1a1a",
  },
  h1: { fontSize: 26, margin: "0 0 6px" },
  h2: { fontSize: 17, margin: "0 0 4px", fontWeight: 700 },
  h3: {
    fontSize: 12,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "#888",
    margin: "0 0 10px",
  },
  sub: { color: "#666", margin: "0 0 28px", fontSize: 14 },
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
  progressWrap: {
    position: "relative",
    height: 26,
    background: "#f0f0f0",
    borderRadius: 8,
    marginTop: 20,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    background: "#5a52a0",
    transition: "width 0.3s ease",
  },
  stage: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 600,
    color: "#333",
  },
  error: { color: "#c0392b", marginTop: 16, fontSize: 14 },
  result: {
    marginTop: 28,
    border: "1px solid #e8e8e8",
    borderRadius: 12,
    background: "#fafafa",
    overflow: "hidden",
  },
  resultHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 20px",
    borderBottom: "1px solid #e8e8e8",
    background: "#fff",
  },
  previewLink: {
    fontSize: 13,
    fontWeight: 600,
    color: "#5a52a0",
    textDecoration: "none",
  },
  section: {
    padding: "16px 20px",
    borderBottom: "1px solid #f0f0f0",
  },
  kv: {
    display: "flex",
    gap: 12,
    fontSize: 13,
    marginBottom: 4,
    alignItems: "flex-start",
  },
  kvLabel: {
    color: "#888",
    minWidth: 110,
    flexShrink: 0,
  },
  kvValue: {
    color: "#1a1a1a",
    wordBreak: "break-all",
  },
};
