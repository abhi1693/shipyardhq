# Engineering, Testing, Security and Release

Read this guide for all repository work. Combine it with the root `AGENTS.md`, [performance-and-data.md](performance-and-data.md) for data/performance scope, and [design-workflow.md](design-workflow.md) for UX scope.

## Project conventions

- Use TypeScript functional React 19 components and Tailwind CSS 4. Prefer Server Components unless client hooks are required.
- Component names are PascalCase (`InvoicesPanel.tsx`); hooks/utilities are camelCase; environment variables are SCREAMING_SNAKE_CASE. Route directories are lowercase.
- Favor existing Tailwind utilities, tokens, components and patterns. Run configured Prettier/ESLint autofix before pushing when applicable; inspect the resulting diff so formatting does not absorb unrelated edits.
- Keep data access in `lib/`. Preserve the Atomic Design dependency direction: atoms → molecules → organisms → templates → pages → layout.
- Keep static assets in `public/`, automation under `scripts/`, and Prisma schema/migrations/seeds under `prisma/`.

## Commands and verification

Read `package.json` before choosing commands; names and installed tools are authoritative. Common commands:

- `npm run dev`: Next.js development server on port 3000.
- `npm run build`: production compilation and standalone asset preparation; run before every PR when implementation scope requires it.
- `npm start`: serve built app for smoke checks.
- `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:tools`, `npm run typecheck:all`.
- Prisma: `npm run prisma:generate`, `npm run prisma:deploy`, `npm run prisma:migrate:reset`, seed commands. Check exact scripts first.
- Tests: `npm test`, `npm run test:ci` or narrower existing test commands. Do not add/run tests unless the user asks to test/verify or repository requirements for the requested change require checks.

Run checks relevant to the request and repository policy. Investigate failures rather than hiding them. State command and outcome. Do not claim lint/build/type/test pass unless actually observed. Do not run destructive resets or seeds against uncertain/non-isolated databases. Never put credentials in logs, command output, source, reports or commits.

## Prisma and configuration

Regenerate Prisma client after relevant schema changes. Document schema impacts and rollback steps for PRs. Required environment variables include `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and `DODO_API_KEY`; put local secrets in `.env.local` only. Reset flows require `npm run prisma:init` followed by `npx prisma migrate reset --force`; this is destructive and must only run in the clearly intended isolated environment with authorization. Avoid logging sensitive payloads to third parties.

## Commit and pull request

Use Conventional Commits with a scope where useful, e.g. `feat(app/dashboard): add usage graph`. PRs state scope, link work items and include screenshots/GIFs for UI changes. Include schema impacts and rollback steps when applicable. Preserve user changes and avoid staging unrelated files.

## Release boundaries

An implementation request alone does not imply permission to deploy, publish, merge or release unless clearly authorized by the user/context. For authorized releases, identify intended environment, source revision, deployment mechanism, migration order and rollback path. Verify the live target before claiming deployment acceptance. For previews and production, do not silently substitute one for the other. Report external CI status as observed; do not wait for it if the user says not to.
