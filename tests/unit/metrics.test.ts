import { describe, expect, it } from "vitest"

import {
  otelResourceAttributes,
  otlpMetricsEndpoint,
} from "@/lib/server/metrics/otel"
import { normalizeMetricRoute } from "@/lib/server/metrics/registry"

describe("metrics registry", () => {
  it("normalizes high-cardinality paths into stable route labels", () => {
    expect(
      normalizeMetricRoute("https://shipyardhq.dev/products/openclaw"),
    ).toBe("/products/:slug")
    expect(
      normalizeMetricRoute(
        "https://shipyardhq.dev/api/products/openclaw/upvote",
      ),
    ).toBe("/api/products/:slug/upvote")
    expect(
      normalizeMetricRoute(
        "https://shipyardhq.dev/member/products/add/c123/configuration",
      ),
    ).toBe("/member/products/add/:draftId/:step")
  })

  it("bounds asset and unmatched labels independently of path and query", () => {
    const labels = new Set<string>()
    for (let i = 0; i < 1000; i++) {
      for (const path of [
        `/_next/static/chunks/${i}.js`,
        `/images/${i}.png`,
        `/probe-${i}?uid=${i}`,
      ]) {
        labels.add(normalizeMetricRoute(path))
      }
    }
    expect(labels).toEqual(
      new Set(["/_next/static/:path", "/assets/:path", "unmatched"]),
    )
    expect(normalizeMetricRoute("/pricing?q=plan")).toBe("/pricing")
    expect(normalizeMetricRoute("/tools/example")).toBe("/tools/:slug")
    expect(normalizeMetricRoute("http://[invalid")).toBe("unknown")
  })
})

describe("OTel metrics configuration", () => {
  it("uses the explicit OTLP metrics endpoint when configured", () => {
    expect(
      otlpMetricsEndpoint({
        OTEL_EXPORTER_OTLP_METRICS_ENDPOINT: "http://collector:4318/v1/metrics",
        OTEL_EXPORTER_OTLP_ENDPOINT: "http://ignored:4318",
      }),
    ).toBe("http://collector:4318/v1/metrics")
  })

  it("derives the metrics endpoint from the generic OTLP endpoint", () => {
    expect(
      otlpMetricsEndpoint({
        OTEL_EXPORTER_OTLP_ENDPOINT: "http://collector:4318/",
      }),
    ).toBe("http://collector:4318/v1/metrics")
  })

  it("uses standard resource attributes for dashboard label promotion", () => {
    expect(
      otelResourceAttributes({
        NODE_ENV: "production",
        APP_VERSION: "v1.4.49",
        OTEL_RESOURCE_ATTRIBUTES:
          "service.namespace=shipyard,deployment.environment.name=production",
        OTEL_SERVICE_NAME: "shipyardhq",
        npm_package_version: "0.0.0",
      }),
    ).toMatchObject({
      "deployment.environment.name": "production",
      "service.name": "shipyardhq",
      "service.namespace": "shipyard",
      "service.version": "1.4.49",
    })
  })

  it("keeps an explicit service version resource attribute", () => {
    expect(
      otelResourceAttributes({
        APP_VERSION: "v1.4.49",
        OTEL_RESOURCE_ATTRIBUTES: "service.version=1.2.3",
      }),
    ).toMatchObject({
      "service.version": "1.2.3",
    })
  })
})
