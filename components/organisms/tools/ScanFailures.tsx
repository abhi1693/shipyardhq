import type { ScanResult } from "@/lib/tools/bulk-seo-audit"
export type MultiReportProps = {
  results: ScanResult[]
  loading: boolean
  retry: (urls: string[]) => void
}
export function ScanFailures({
  failed,
  loading,
  retry,
}: Omit<MultiReportProps, "results"> & { failed: ScanResult[] }) {
  if (!failed.length) return null
  return (
    <section className="bulk-failures">
      <div className="bulk-heading">
        <h4>
          Couldn’t scan {failed.length} {failed.length === 1 ? "page" : "pages"}
        </h4>
        {failed.length > 1 && (
          <button
            className="tools-text-link"
            disabled={loading}
            onClick={() => retry(failed.map((r) => r.url))}
          >
            Retry all failed
          </button>
        )}
      </div>
      {failed.map((r) => (
        <div key={r.url} className="bulk-heading">
          <p>
            {r.url}
            <br />
            {r.error || "Scan failed"}
          </p>
          <button
            className="tools-text-link"
            disabled={loading}
            aria-label={"Retry " + r.url}
            onClick={() => retry([r.url])}
          >
            Retry
          </button>
        </div>
      ))}
    </section>
  )
}
