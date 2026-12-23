# Repository Agent Instructions

Shipyard HQ is a production application built with Next.js App Router, Prisma, React and Tailwind. These instructions govern every agent working in this repository. They apply to investigations, audits, proposals, plans, implementation, verification and release, including short requests and follow-ups.

## Always follow this contract

1. Read this file at the beginning of every repository task. Then read the linked instruction files that apply to the request before acting. Re-read relevant sections before handoff. A user request is not exempt merely because it does not mention these guidelines.
2. Classify the deliverable: investigation, design audit, design proposal, implementation plan, implementation, verification or release. Combine requirements for mixed work. Preserve the requested scope. Investigation, audit and planning do not authorize implementation, publication or release.
3. Establish the target before work: current checkout unless the user specifies otherwise; branch and commit; existing working tree changes to preserve; intended environment; route/component/data surface; deliverable. Do not overwrite, discard, stage or include unrelated changes. Never silently substitute production, another worktree or a stale build. For rendered work, prove the server belongs to this checkout and its output matches current source.
4. Identify applicable instructions, skills, tools, commands, data and gates. Keep a concise checklist with evidence as work proceeds. State any material target mismatch or blocker early. Discover and read skills before applying them; user instructions take precedence over skill defaults.
5. Complete required work before relying on its results. If a required tool is unavailable, attempt the documented setup or fallback where authorized, record the actual obstacle, do equivalent manual checks and mark the automated gate BLOCKED. Continue independent work. Do not defer research required by the requested deliverable.
6. Preserve user authorization boundaries. Do not perform external publication, deployment, release or communications unless requested or already authorized. Do not ask again for authorization already given. Ask only when necessary information or approval is genuinely required; meanwhile continue independent work.
7. Do not claim a check passed unless it ran and its evidence supports the claim. Do not call an unattempted check blocked or inapplicable. Keep uncertainty and limitations explicit.
8. Before handoff, revisit the request and corrections, inspect the diff and preserved work, reconcile the checklist, resolve in-scope issues, and report applicable gates with evidence and remaining risks. Follow [engineering and release](docs/agent-guides/engineering.md) and [handoff](docs/agent-guides/handoff.md).

## Read the applicable guide

- **Every task:** this file; [engineering and release](docs/agent-guides/engineering.md); [handoff](docs/agent-guides/handoff.md).
- **Any task evaluating, proposing, changing or verifying user experience:** [design workflow](docs/agent-guides/design-workflow.md), including its stage matrix, product/commercial requirements, research, implementation and verification standards.
- **Any rendering, data-access, cache, API or performance work:** [performance and data](docs/agent-guides/performance-and-data.md).
- **Any test, schema, security, configuration or release work:** [engineering and release](docs/agent-guides/engineering.md).

If a task touches multiple areas, read all corresponding guides. The guides are mandatory policy, not optional reference material.

## Repository map

- `app/`: routes, layouts and API handlers; route folders are lowercase and route helpers stay with their segment.
- `components/`: Atomic Design layers `atoms/` → `molecules/` → `organisms/` → `templates/` → `pages/` → `layout/`. Higher layers compose lower layers; lower layers never import higher layers.
- `hooks/`, `lib/`, `types/`: shared hooks, business/data access logic and types. Keep data access in `lib/` to avoid circular imports.
- `prisma/`: schema, migrations and seeds. Regenerate the client with `npm run prisma:generate` when needed.
- `public/`: static assets. `scripts/`: automation and operational scripts.

## Next.js version warning

This repository's installed Next.js may differ materially from general training knowledge. Before writing or changing Next.js code, read the relevant guide under `node_modules/next/dist/docs/` resolved from this repository (or the relevant package in a monorepo). Heed deprecations and installed-version conventions. The CLI-generated agent upgrade reminders are authoritative unless the user declines an upgrade. The `BEGIN:nextjs-agent-rules` block below is maintained by Next.js; verify its generator before changing it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
