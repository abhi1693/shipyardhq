# syntax=docker/dockerfile:1

FROM node:26.15.0-alpine3.24@sha256:5ad993aa6dbdfde1ee44f2e9d3cfba127e9985815965d4269b7ade77b54a8392 AS node

# Alpine 3.23 has the patched BusyBox build on ARM64. Keep all APKs on
# one stable branch and use the official musl Node binary in both stages.
FROM alpine:3.23@sha256:469c9ea410b9215eaee7976ba6c0639039b444be8e5d638f7abbada189971eb2 AS base

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_VERSION=26.15.0
WORKDIR /app

# Keep the shared build/runtime tools patched. Fleet requires GNU tar when
# creating and extracting its standalone build artifacts.
RUN apk upgrade --no-cache \
  && apk add --no-cache ca-certificates "busybox>=1.37.0-r34" "openssl>=3.5.10-r0" tar libatomic libstdc++
COPY --from=node /usr/local/bin/node /usr/local/bin/node
RUN test "$(node --version)" = "v$NODE_VERSION"

FROM base AS deps

RUN --mount=type=bind,from=node,source=/usr/local/lib/node_modules/npm,target=/tmp/npm \
    node /tmp/npm/bin/npm-cli.js install --global npm@11.21.3
COPY package.json package-lock.json .npmrc ./
# Fleet builds Next.js in this image but does not run ESLint. Keep build/test
# tooling while excluding lint-only packages. The normal source CI separately
# checks the complete lockfile and the maintained bounded braces implementation.
COPY packages/braces ./packages/braces
RUN npm ci --ignore-scripts \
  && rm -rf node_modules/eslint-config-next node_modules/@next/eslint-plugin-next \
    node_modules/fast-glob node_modules/micromatch node_modules/braces

FROM base AS runner

# Fleet invokes npm run for builds, migrations, workers and scheduled jobs.
# The package manager stays in the dependency stage.
COPY --chmod=755 scripts/runtime/npm-run.sh /usr/local/bin/npm

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NODE_OPTIONS=--max-old-space-size=4096

RUN addgroup -S -g 1001 nodejs \
  && adduser -S -D -H -u 1001 -G nodejs nextjs

COPY --from=deps --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --chown=nextjs:nodejs . .
RUN mkdir -p /app/.next \
  && chown nextjs:nodejs /app /app/.next \
  && chmod +x /app/docker-entrypoint.sh

ARG APP_VERSION=0.0.0
ENV APP_VERSION=$APP_VERSION
LABEL org.opencontainers.image.version=$APP_VERSION

USER nextjs

# Fetch the checksum-verified native Prisma CLI engine while building. Runtime
# generation/migration must not depend on reaching the Prisma download service.
# Generation reads this synthetic URL but does not connect to a database.
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:1/shipyard_build npm run prisma:generate

EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["web"]
