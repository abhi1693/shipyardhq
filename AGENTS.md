# Repository Guidelines

Shipyard HQ runs on Next.js App Router with Prisma and Tailwind. Use this guide to stay aligned with house standards.

## Project Structure & Module Organization

- `app/` hosts routes, layouts, and API handlers; keep segment folders lowercase and colocate route helpers inside the segment.
- `components/` follows Atomic Design (`atoms/` → `molecules` → `organisms` → `pages` → `layout`); only import upward.
- Shared logic lives in `hooks/`, `lib/`, and `types/`; keep data access in `lib/` to avoid circular imports.
- Prisma schema, migrations, and seeds sit in `prisma/`; regenerate clients with `npm run prisma:generate`.
- Static assets belong in `public/`; automation scripts in `scripts/`.

## Build and Development Commands

- `npm run dev` starts the Next.js dev server with hot reload.
- `npm run build` compiles production bundles; run before every PR.
- `npm start` serves the built app for smoke checks.
- `npm run lint` and `npm run format` enforce ESLint and Prettier (2-space indent, semicolons per config).
- Prisma lifecycle: `npm run prisma:init`, `npm run prisma:deploy`, `npm run prisma:migrate:reset`, `npm run prisma:seed`.

## Coding Style & Naming Conventions

- Default to TypeScript functional React 19 components and Tailwind CSS 4; prefer server components unless client hooks are required.
- Name components in PascalCase (`InvoicesPanel.tsx`), hooks/utilities in camelCase, env vars in SCREAMING_SNAKE_CASE.
- Keep route folders lowercase, favor Tailwind utility classes, and rely on Prettier plus ESLint autofix before pushing.

## Commit & Pull Request Guidelines

- Use Conventional Commits (`feat:`, `fix:`, `chore:`) with scoped messages, e.g. `feat(app/dashboard): add usage graph`.
- PRs must describe scope, link work items, and include screenshots or GIFs whenever UI changes.
- Verify `npm run lint`, `npm run format`, `npm run build`, and any Prisma commands touched; document schema impacts and rollback steps.

## Security & Configuration Tips

- Required env vars: `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DODO_API_KEY`; store them in `.env.local` only.
- For reset flows run `npm run prisma:init` then `npx prisma migrate reset --force`; avoid logging sensitive payloads to third-party services.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
