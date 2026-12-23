# Performance, Data and Freshness Requirements

Read for rendering, API, cache, database, analytics, client-bundle or performance work. These requirements apply before and after changes; use [design-workflow.md](design-workflow.md) as well when user experience is involved.

## Measure before changing

For the same route, dataset and action, record browser waterfall and server work before and after: document TTFB, transferred bytes, client JS, API request count, database query count/duration and cache hits on cold and warm visits. Include navigation, repeated interactions and refresh. Investigate regressions and verify claimed gains with measurements.

## Rendering, APIs and Prisma

- Render the useful shell and primary content on the server. Server Components should call shared server functions directly, not the app's own HTTP endpoints. Do not fetch identical data again during hydration.
- Deduplicate identical reads within a request. Parallelize independent work within connection limits, defer optional work and keep slow dependencies off the critical path.
- Prisma selects only needed fields. Batch related reads, bound lists, paginate and eliminate per-row queries. Inspect slow query plans before adding indexes; avoid redundant counts and oversized responses.
- Debounce high-frequency input, cancel obsolete requests and ignore late responses. Pause background refresh while hidden. Use bounded retries with backoff for transient reads.
- Size responsive images, reserve aspect ratios, optimize fonts, prioritize the real LCP resource and lazy-load offscreen media/optional widgets. Measure third-party scripts and animation. Never hide required content, delay consent or disable production features to improve a score.

## Cache ownership and freshness

For each read, define owner, cache key, freshness window and invalidation event. Follow installed Next.js docs and `lib/cache/` conventions for `"use cache"`, `applyCache`, `TAGS` and `DEFAULT_TTL`; include every result-changing input. Keep private, permission-sensitive and time-critical eligibility checks out of shared public caches. Recheck authoritative price, inventory and permissions on writes.

Invalidate affected views after successful writes. Verify read-after-write, navigation, another session and time transitions (campaign starts/expiry, weekly rollover). Refresh only affected data. Avoid blanket cache clears, polling every component and unnecessary route refreshes. Check cold misses, warm hits and stale responses under concurrency.

## Performance acceptance

For each affected public page target 90+ in Lighthouse Performance, Accessibility, Best Practices and SEO on mobile and desktop. Use applicable categories on private pages while preserving intentional indexing restrictions. Target LCP ≤ 2.5 s, CLS ≤ 0.1 and field INP ≤ 200 ms at the 75th percentile when field data exists; lab measurements do not establish field INP.

Use a production build, representative data and production-equivalent assets in isolation. Keep Chrome/Lighthouse versions, throttling and conditions identical before/after. From repo root build, then run the standalone server on loopback port 3100. Confirm audited URL, response, rendered source version and auth state. Capture three cold mobile and three desktop runs per affected URL, compare per-category medians, inspect outliers and separately test warm navigation. A median below target or a material regression requires tracing, fixing and rerunning. Report score, request deltas, reports, unavailable measures and blockers; do not claim unmeasured passes.

Use the implemented scripts only after checking their behavior and dependencies in `package.json`/`scripts/`: `design:performance` performs six Lighthouse runs and stores JSON reports plus median summary. Set `DESIGN_REPORT_DIR` to place artifacts outside Git when appropriate. `design:capture` may be BLOCKED if the configured capture implementation is unavailable; that does not waive screenshots required by the task.
