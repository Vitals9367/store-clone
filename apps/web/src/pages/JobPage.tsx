import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchPageData, streamJob, type JobStatus, type PageData } from "@web/api";

export function JobPage() {
  const { id } = useParams<{ id: string }>();
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [data, setData] = useState<PageData | null>(null);
  const [pageCloneId, setPageCloneId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    const unsub = streamJob(id, async (s) => {
      setStatus(s);
      if (s.state === "completed" && s.result) {
        setPageCloneId(s.result.storeCloneId);
        try {
          const d = await fetchPageData(s.result.storeCloneId);
          setData(d);
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
      if (s.state === "failed") {
        setError(s.failedReason ?? "job failed");
      }
    });
    return unsub;
  }, [id]);

  const percent = typeof status?.progress === "object" && status.progress
    ? (status.progress as { percent?: number }).percent ?? 0
    : 0;
  const stage = typeof status?.progress === "object" && status.progress
    ? (status.progress as { stage?: string }).stage ?? status?.state ?? "queued"
    : status?.state ?? "queued";

  const done = status?.state === "completed";
  const failed = status?.state === "failed";

  return (
    <div style={S.root}>
      {/* Preview area */}
      {done && pageCloneId ? (
        <iframe
          src={`/api/store-clone/${pageCloneId}/preview`}
          style={S.iframe}
          title="Page preview"
          sandbox="allow-same-origin"
        />
      ) : (
        <div style={S.loadingScreen}>
          {failed ? (
            <p style={S.errorMsg}>Failed: {error}</p>
          ) : (
            <div style={S.loadingInner}>
              <p style={S.loadingLabel}>{stage}</p>
              <div style={S.progressWrap}>
                <div style={{ ...S.progressBar, width: `${percent}%` }} />
              </div>
              <p style={S.pct}>{percent}%</p>
            </div>
          )}
        </div>
      )}

      {/* Details panel — top right */}
      <div style={S.panel}>
        <Link to="/" style={S.back}>← New clone</Link>

        {data ? (
          <>
            {data.product?.title && (
              <p style={S.productTitle}>{data.product.title}</p>
            )}
            <div style={S.meta}>
              <span style={S.badge}>{data.colors.length} colors</span>
              <span style={S.badge}>{data.fontUrls.length} fonts</span>
              <span style={S.badge}>{data.imageUrls.length} images</span>
            </div>
            {data.product?.price && (
              <p style={S.price}>{data.product.price}</p>
            )}
            {data.product?.featuredImage && (
              <img src={data.product.featuredImage} alt="" style={S.thumb} />
            )}
            <div style={S.divider} />
            <p style={S.slug}>{data.slug}</p>
            <p style={S.capturedAt}>{new Date(data.capturedAt).toLocaleString()}</p>
          </>
        ) : (
          <div style={S.skeleton}>
            <div style={{ ...S.skLine, width: "70%" }} />
            <div style={{ ...S.skLine, width: "40%", marginTop: 8 }} />
            <div style={{ ...S.skLine, width: "55%", marginTop: 8 }} />
          </div>
        )}

        {pageCloneId && (
          <a
            href={`/api/store-clone/${pageCloneId}`}
            target="_blank"
            rel="noreferrer"
            style={S.openBtn}
          >
            Raw JSON ↗
          </a>
        )}
      </div>
    </div>
  );
}

const S: Record<string, React.CSSProperties> = {
  root: {
    position: "fixed",
    inset: 0,
    background: "#f0f0f0",
  },
  iframe: {
    width: "100%",
    height: "100%",
    border: "none",
    display: "block",
  },
  loadingScreen: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f7f7f7",
  },
  loadingInner: {
    textAlign: "center",
    width: 320,
  },
  loadingLabel: {
    fontSize: 14,
    color: "#555",
    textTransform: "capitalize",
    margin: "0 0 14px",
    fontFamily: "-apple-system, system-ui, sans-serif",
  },
  progressWrap: {
    height: 6,
    background: "#e0e0e0",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    background: "#5a52a0",
    transition: "width 0.4s ease",
    borderRadius: 3,
  },
  pct: {
    fontSize: 12,
    color: "#5a52a0",
    fontWeight: 600,
    margin: "10px 0 0",
    fontFamily: "-apple-system, system-ui, sans-serif",
  },
  errorMsg: {
    color: "#c0392b",
    fontSize: 14,
    fontFamily: "-apple-system, system-ui, sans-serif",
  },
  panel: {
    position: "fixed",
    top: 16,
    right: 16,
    width: 240,
    background: "rgba(255,255,255,0.96)",
    backdropFilter: "blur(8px)",
    borderRadius: 12,
    border: "1px solid rgba(0,0,0,0.1)",
    padding: "14px 16px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
    fontFamily: "-apple-system, system-ui, sans-serif",
    zIndex: 100,
  },
  back: {
    fontSize: 12,
    color: "#5a52a0",
    textDecoration: "none",
    display: "block",
    marginBottom: 12,
  },
  productTitle: {
    fontSize: 14,
    fontWeight: 600,
    margin: "0 0 8px",
    color: "#1a1a1a",
    lineHeight: 1.3,
  },
  meta: {
    display: "flex",
    gap: 4,
    flexWrap: "wrap",
    marginBottom: 8,
  },
  badge: {
    fontSize: 11,
    background: "#f0f0f0",
    color: "#555",
    padding: "2px 7px",
    borderRadius: 10,
  },
  price: {
    fontSize: 13,
    color: "#333",
    margin: "0 0 8px",
    fontWeight: 500,
  },
  thumb: {
    width: "100%",
    borderRadius: 8,
    border: "1px solid #eee",
    display: "block",
    marginBottom: 10,
  },
  divider: {
    height: 1,
    background: "#eee",
    margin: "8px 0",
  },
  slug: {
    fontSize: 11,
    color: "#999",
    margin: "0 0 2px",
    fontFamily: "monospace",
    wordBreak: "break-all",
  },
  capturedAt: {
    fontSize: 11,
    color: "#bbb",
    margin: "0 0 12px",
  },
  openBtn: {
    display: "block",
    textAlign: "center",
    fontSize: 12,
    fontWeight: 600,
    color: "#fff",
    background: "#5a52a0",
    borderRadius: 7,
    padding: "8px 0",
    textDecoration: "none",
    marginTop: 4,
  },
  skeleton: { padding: "4px 0" },
  skLine: {
    height: 12,
    background: "#f0f0f0",
    borderRadius: 4,
  },
};
