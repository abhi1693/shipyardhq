"use client"

import { Suspense, useState } from "react"
import dynamic from "next/dynamic"
import type {
  DeliveryReport,
  PageSpeedReport,
} from "@/lib/tools/page-speed-report"
import { Input } from "@/components/atoms/input"
import { Checkbox } from "@/components/atoms/checkbox"
import { Button } from "@/components/atoms/button"
import { htmlSource, webAddress } from "@/lib/tools/local-source"
import {
  resultCardSize,
  ToolSelect,
  ToolMetric,
  ToolInputPanel,
  ToolRetry,
  ToolPanel,
} from "./ToolWorkspaceUi"

import { VitalsSkeleton } from "./ToolResultSkeleton"

const WebVitalsReport = dynamic(() =>
  import("./WebVitalsReport").then((module) => module.WebVitalsReport),
)

function summarizeDelivery(page: DeliveryReport) {
  const doc = htmlSource(page.html)
  const scripts = Array.from(doc.querySelectorAll("script[src]")).filter(
    (script) => {
      const type = (script.getAttribute("type") || "").trim().toLowerCase()
      return (
        !script.hasAttribute("async") &&
        !script.hasAttribute("defer") &&
        !script.hasAttribute("nomodule") &&
        [
          "",
          "text/javascript",
          "application/javascript",
          "text/ecmascript",
          "application/ecmascript",
        ].includes(type)
      )
    },
  )
  return {
    url: page.url,
    durationMs: page.durationMs,
    sizeBytes: page.sizeBytes,
    scripts: scripts.length,
    styles: doc.querySelectorAll('link[rel~="stylesheet" i][href]').length,
  }
}
export function CoreWebVitalsTool() {
  type Device = PageSpeedReport["strategy"]
  const [reports, setReports] = useState<
    Partial<Record<Device, PageSpeedReport>>
  >({})
  const [delivery, setDelivery] = useState<
    (ReturnType<typeof summarizeDelivery> & { agenticBrowsing: boolean }) | null
  >(null)
  const [error, setError] = useState("")
  const [checking, setChecking] = useState(false)
  const [url, setUrl] = useState("")
  const [strategy, setStrategy] = useState<Device>("mobile")
  const [agenticBrowsing, setAgenticBrowsing] = useState(false)
  const data = reports[strategy]
  const other = strategy === "mobile" ? "desktop" : "mobile"
  function selectDevice(device: Device) {
    setStrategy(device)
    setDelivery(null)
    setError("")
  }
  function reset() {
    setReports({})
    selectDevice(strategy)
  }
  async function checkLive(device: Device = strategy) {
    if (checking) return
    selectDevice(device)
    setReports((previous) => ({ ...previous, [device]: undefined }))
    setChecking(true)
    try {
      const value = url.trim()
      const target = webAddress(
        /^[a-z][a-z\d+.-]*:/i.test(value) ? value : "https://" + value,
      )
      if (!target.hostname.includes(".") && !target.hostname.startsWith("["))
        throw new Error("Enter a public domain such as example.com.")
      if (target.username || target.password)
        throw new Error("Enter a public URL without credentials.")
      const [response, validators] = await Promise.all([
        fetch("/api/tools/page-speed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: target.href,
            strategy: device,
            report: true,
            agenticBrowsing,
          }),
          signal: AbortSignal.timeout(175000),
        }),
        import("@/lib/tools/page-speed-report"),
      ])
      const report = await response.json().catch(() => null)
      if (!report || typeof report !== "object")
        throw new Error(
          "PageSpeed did not return a report. Try again in a moment.",
        )
      if (!response.ok)
        throw new Error(report.error || "The PageSpeed check could not finish.")
      if (report.delivery) {
        setDelivery({
          ...summarizeDelivery(validators.parseDeliveryReport(report.delivery)),
          agenticBrowsing,
        })
        return
      }
      const result = validators.parsePageSpeedReport(report)
      if (result.strategy !== device)
        throw new Error(
          "PageSpeed returned a different device. Run the check again.",
        )
      setReports((previous) => ({ ...previous, [device]: result }))
    } catch (e) {
      setError(
        e instanceof Error && e.name === "TimeoutError"
          ? "PageSpeed took too long. Try again in a moment."
          : e instanceof TypeError
            ? "Could not reach PageSpeed. Check your connection and try again."
            : e instanceof Error
              ? e.message
              : "The PageSpeed report could not be read.",
      )
    } finally {
      setChecking(false)
    }
  }
  return (
    <div className="tool-report-workspace space-y-5">
      <ToolInputPanel>
        <form
          id="vitals-form"
          autoComplete="off"
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void checkLive()
          }}
        >
          <label className="grid min-w-0 flex-[1_1_16rem] gap-2">
            <span className="font-semibold">Page URL</span>
            <Input
              id="vitals-url"
              name="url"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={url}
              placeholder="https://example.com"
              onChange={(e) => {
                reset()
                setUrl(e.target.value)
              }}
              required
              disabled={checking}
            />
          </label>
          <div className="grid min-w-32 gap-2">
            <label className="font-semibold" htmlFor="vitals-device">
              Device
            </label>
            <ToolSelect
              id="vitals-device"
              value={strategy}
              disabled={checking}
              onValueChange={(value) =>
                selectDevice(value === "desktop" ? "desktop" : "mobile")
              }
              options={[
                ["mobile", "Mobile"],
                ["desktop", "Desktop"],
              ]}
            />
          </div>
          <Button type="submit" pending={checking}>
            Run PageSpeed
          </Button>
          <label className="flex w-full items-center gap-2 text-sm">
            <Checkbox
              checked={agenticBrowsing}
              disabled={checking}
              onCheckedChange={(value) => {
                reset()
                setAgenticBrowsing(value === true)
              }}
            />
            <span>
              Include Agentic Browsing checks{" "}
              <span className="text-muted-foreground">
                to test how browser agents navigate this page.
              </span>
            </span>
          </label>
        </form>
      </ToolInputPanel>
      {checking && <VitalsSkeleton />}
      {error && <ToolRetry form="vitals-form" message={error} />}
      {delivery && (
        <span className="sr-only" role="status">
          Results ready.
        </span>
      )}
      {delivery && (
        <ToolPanel
          id="vitals-delivery"
          className={resultCardSize.report}
          title="Core Web Vitals could not be assessed"
          description={delivery.url}
          action={
            <Button type="submit" variant="outline" form="vitals-form">
              Try again
            </Button>
          }
        >
          <p className="mb-4 max-w-prose text-sm leading-6">
            Only the HTML response could be measured. Run PageSpeed again to get
            a performance score and check for real-user data.
          </p>
          {delivery.agenticBrowsing && (
            <p className="mb-4 text-sm">
              Agentic Browsing checks were unavailable for this run.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <ToolMetric
              label="HTML fetch time"
              value={`${delivery.durationMs.toLocaleString()} ms`}
              detail="Includes redirects and downloading the HTML"
            />
            <ToolMetric
              label="HTML size"
              value={`${(delivery.sizeBytes / 1024).toFixed(1)} KiB`}
              detail="Decoded document"
            />
            <ToolMetric label="Linked stylesheets" value={delivery.styles} />
            <ToolMetric
              label="Synchronous scripts"
              value={delivery.scripts}
              detail="External classic scripts without async or defer"
            />
          </div>
          {delivery.scripts > 0 && (
            <p className="mt-4 text-sm leading-6">
              Check which synchronous scripts need to run during parsing.
              Deferring nonessential scripts can let the browser continue
              building the page.
            </p>
          )}
        </ToolPanel>
      )}
      {data && (
        <Suspense fallback={<VitalsSkeleton />}>
          <span className="sr-only" role="status">
            Results ready.
          </span>
          <WebVitalsReport
            report={data}
            comparison={reports[other]}
            onCompare={() => void checkLive(other)}
          />
        </Suspense>
      )}
    </div>
  )
}
