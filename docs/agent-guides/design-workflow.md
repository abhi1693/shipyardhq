# Mandatory Design and UX Workflow

This guide applies to all work that evaluates, proposes, changes or verifies an experience: public and authenticated pages, shared components, responsive variants, wireframes, and follow-up edits. Read it with the repository root `AGENTS.md`. An audit or plan does not authorize implementation.

## Required stages

| Stage | Evidence required |
| --- | --- |
| 0. Confirm scope | Verified checkout and server target where relevant, working-tree state, scope, applicable skills/tools and checklist. |
| 1. Understand product | Audiences, jobs, business outcomes, user journeys, promises, data contracts, actual data and consequences of behavior changes. Label observations, source evidence and assumptions. |
| 2. Capture baseline | First viewport and full-page screenshots, relevant states and observed behavior on the verified target; performance baseline before changes. |
| 3. Research and audit | Hallmark audit, Astryx patterns, three opened and visually inspected 21st references, ordered Unslop review, and Hairline applicability. Record findings and decisions, not just tool invocation. |
| 4. Compare directions | At least two distinct directions against the same user, commercial, accessibility, responsive and performance criteria, including trade-offs and rejected choices. |
| 5. Specify design | Recommendation when requested; desktop and phone sketches; first impression; reading and keyboard order; primary/secondary actions; component responsibilities; states and acceptance criteria. |
| 6. Implement | Scoped changes, regression coverage and successful functional checks; investigate failures. |
| 7. Verify and iterate | Rendered review, interaction, accessibility, freshness and performance evidence. Fix material defects and recapture the same views. |
| 8. Hand off | Pre-handoff review, linked evidence, limitations and separate verdicts for applicable areas. |

| Deliverable | Stages |
| --- | --- |
| Design audit or UX review | 0–4 and 8; compare remedies without implementing. |
| Design proposal, wireframe or UI plan | 0–5 and 8; finish research before recommendation. |
| UI implementation or redesign | 0–8. |
| Verification of existing UI change | 0–3, 7 and 8; add 4–5 if proposing a new direction. |
| UI follow-up or release | Apply matching row; repeat affected stages and invalidate stale evidence. |

Reuse evidence only when it covers the same target/version, state, dataset and viewport. A shared component change requires representative consumers, including the narrowest container and busiest page. A new page requires baseline evidence for its entry point and related journey.

## Product and commercial understanding

- For each audience, identify what they came to do, success criteria and the business outcome. Trace entry points, primary/secondary actions, destinations and return paths.
- Inspect relevant public and authenticated screens, pricing, ad offers, catalog, checkout, API contracts, models and actual data before changing labels, pricing, capacity or eligibility.
- Before removing, hiding or deprioritizing content, explain its purpose, beneficiaries, value at risk and how each direction preserves or improves that value.
- Assess empty, partial and full inventory separately. Consider education, discovery, acquisition and revenue before collapsing an empty area. For unsold placements, compare in-context demonstrations with alternatives and assess effects on visitors and paying customers.
- Label illustrative examples. Keep them separate from real inventory, rankings, customer activity, paid impressions and clicks. An empty delivery response does not prove booking availability. Verify Homepage spotlight above the launch feed and Premium billboard inside it, on mobile and during empty weeks.

## Tools and research

Check installed tools and read applicable `SKILL.md` files before use. Install only missing tools; verify discovery after a fresh-session activation when possible and use documented fallbacks meanwhile. Keep agent tooling out of the app bundle. Do not paste whole templates, send private data to external services, or add a dependency solely to satisfy a checklist.

- **Hallmark:** use for new pages/substantial redesigns and named audits. Preserve Shipyard identity. Record hierarchy, identity and complete affected UI findings. Run static review with `node ~/.agents/skills/hallmark/scripts/sloplint.mjs <files> --genre <genre>` using the installed path. Review each finding; scores alone do not prove quality.
- **Astryx:** for page composition run `astryx build "<task>"`; for smaller changes run `astryx search "<pattern>"` and `astryx component <Name>`. Record applicable interaction/layout/accessibility patterns. Implement with existing Shipyard primitives and tokens.
- **21st:** find one concrete UI problem at a time. Open and compare at least three rendered references; name/link them and state what fits and conflicts. Search snippets do not count. Run its check on changed UI. Prefer offline CLI for private code.
- **Unslop:** inspect existing screen, then review spacing, color, icons, copy, type, layout, details, visuals and motion in that order. Repeat on rendered result and fix causes.
- **Hairline:** state whether a figure improves comprehension. Prefer static artwork when interaction adds no value; reserve space and check keyboard, touch and reduced motion when used.
- **Browser/performance:** identify route, viewport, state, action, outcome and screenshot. Record individual Lighthouse runs, medians and report paths when applicable.

If automation is unavailable, first check installation/discovery and attempt its operation where possible. Record the exact failure, equivalent manual checks and remaining gap. Mark that automated gate BLOCKED even if manual review passes.

## Journey-to-component design

1. Open the current page and action destinations. Identify the visitor, what they need first, next action and success. Inspect related pages, contracts and data before changing promises. Capture baseline.
2. Sketch phone and desktop reading/interaction order. Put useful content and primary action within reach; keep visual, DOM and keyboard order coherent. Avoid viewport-height spacers, redundant CTAs and sidebars that displace the task.
3. Search existing components/tokens before building. Atoms own controls/primitives; molecules combine units; organisms coordinate feeds/forms/rows; templates own responsive placement/slots; pages supply route data; layouts own shared shell. Keep queries in `lib/`, pass typed data down and isolate client behavior at the smallest boundary.
4. Define content limits, variants, semantics, interaction and fallback before styling. Reuse shared variants for repeated behavior; keep one-off composition local.
5. Check complete navigation, submit, validation, success, cancellation, back and refresh flows. Preserve deep links, filters, scroll and input where appropriate. Verify visible promises against destinations. Homepage spotlight goes above launch feed, Premium billboard inside it, and paid placements never change organic ranking.

## Visual review and accessibility

- Inspect full-page and close-up screenshots at 320, 390, 768, 1024 and 1440 CSS px, short screens, breakpoint boundaries and 200% zoom. Check alignment, baselines, optical spacing, line breaks, truncation, icon weight, image crop, contrast and section transitions. Inspect the actual first viewport before scrolling.
- Remove generic slogans, fabricated social proof, decorative badges, gratuitous gradients/glows, repeated boxes and competing buttons. Give each section a purpose. Use concrete copy, consistent typography, restrained color and intentional whitespace. Do not add arrows to indicate links; use labels, underline, contrast, hover and visible focus.
- Test every control with keyboard, pointer and touch. Check accessible names, headings, landmarks, focus restoration, dialogs, target size, contrast and reduced motion. Ensure overlays/stretched links do not intercept neighbors. Essential information must survive missing images, disabled animation and slow hydration.
- For each Hallmark issue, record visible symptom, cause/fix, recaptured viewport/state and neighboring component check. Explain remaining material findings.

## State coverage

| State | Verify |
| --- | --- |
| Initial, slow network, partial | Stream useful content first; scope Suspense to independent regions; skeleton geometry matches final content; reserve media space; no false empty/zero flash. |
| Empty, filtered, unavailable | Distinguish empty from failed; useful next step or labeled fallback; recent products separate from weekly counts; no invented availability/scarcity/sponsors. |
| One, many, long, missing | One/full capacity, pagination, long names, missing logos, absent prices, paid+organic; wrapping, order, duplicates, shifts. |
| Interaction/submission | Hover, focus, active, selected, disabled, pending, validation, success, cancel; no duplicate writes; retain input on failure; announce status. |
| Failure/stale/permissions | Timeout, offline, partial failure, retry, expired/forbidden sessions, concurrent edits; unaffected content stays usable; no private cached-data leak. |

Use local fixtures/intercepted requests for hard-to-reproduce states. Keep test purchases, impressions and analytics out of production. Add regression tests for important transitions and boundaries.

## Verification and evidence

Inspect the whole page, components and transitions. Reject crowding, competing primaries, arbitrary decoration, mismatched typography, uneven spacing, disconnected controls and unclear next steps. Fix in scope, recapture same views, compare and repeat until defects are resolved or a concrete blocker remains. For audits/plans, document defects without modifying the application.

For substantial design work, maintain `artifacts/design-reviews/YYYY-MM-DD-<scope>/review.md` with target, journeys, baseline, research, alternatives, recommendation if requested, responsive/component decisions, state coverage, gate results and risks. This directory is gitignored. Link screenshots/reports using paths relative to the review. Keep large generated artifacts outside Git; omit secrets/private data. Read-only reviews belong in response or external artifact. Small tasks may use an inline evidence table.

## Gates by requested work

Use explicit **PASS** with evidence, **FAIL** with observed findings, **BLOCKED** with attempted check and concrete obstacle, or **N/A** with reason. Unattempted mandatory work is not blocked or inapplicable. Separate review completion from product acceptance. Report visual, functional, accessibility, freshness and performance verdicts independently where relevant. Include before/after images for changes and baseline evidence for audits/plans. Never mark design accepted with material defects or required checks unverified.
