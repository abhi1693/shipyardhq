<div align="center">

Prepared patch release: **1.5.42**. See [CHANGELOG.md](CHANGELOG.md) for the dependency refresh, upstream compatibility constraints, and release boundary.
The [release guide](docs/technical-guide.md#deployment) describes the native image,
database/API smoke, version-parity, and GitOps rollout gates.

<h1><a href="https://shipyardhq.dev"><img src="public/brand.png" alt="" width="48" height="48" align="absmiddle" /> Shipyard HQ</a></h1>

### Launch your product. Stay discoverable beyond launch day.

A product launch directory for apps, SaaS, AI tools, APIs, and independent builders.

[![Tests](https://github.com/abhi1693/shipyardhq/actions/workflows/tests.yml/badge.svg?branch=master)](https://github.com/abhi1693/shipyardhq/actions/workflows/tests.yml)
[![Security](https://github.com/abhi1693/shipyardhq/actions/workflows/security.yml/badge.svg?branch=master)](https://github.com/abhi1693/shipyardhq/actions/workflows/security.yml)
[![Latest release](https://img.shields.io/github/v/release/abhi1693/shipyardhq?style=flat-square&color=6366f1)](https://github.com/abhi1693/shipyardhq/releases/latest)

**[Explore products](https://shipyardhq.dev/browse)** · **[Launch your product](https://shipyardhq.dev/member/products/add)** · **[Free SEO tools](https://shipyardhq.dev/tools)**

[Website](https://shipyardhq.dev) · [Leaderboard](https://shipyardhq.dev/leaderboard) · [Guides](https://shipyardhq.dev/guides) · [Advertise](https://shipyardhq.dev/advertise)

</div>

---

Shipyard HQ helps founders give their products a lasting home and helps people
find software worth trying. Publish a product page, reach visitors through
relevant directories, and learn what brings people to your launch.

Browse without an account, or sign in to submit your own product.

## Give your next launch a home

- **Start for free.** Create a public product page with your description, screenshots,
  website, pricing model, and supported platforms.
- **Stay discoverable.** Eligible products appear across launch feeds, categories,
  tags, and other directories, so discovery can continue after launch day.
- **See what gets attention.** Track product visits, website clicks, votes, and
  rankings from your dashboard.
- **Launch and relaunch for free.** Buy [advertising, founder articles or directory submissions](docs/features/commerce.md) separately when you need them.
  Sponsored visibility is labelled and does not buy an editorial recommendation.

[Submit your product →](https://shipyardhq.dev/member/products/add)

## Find the right tool for the job

Explore apps, SaaS products, developer tools, APIs, and AI products by what you need
and how you work. Browse by [category](https://shipyardhq.dev/categories),
[tag](https://shipyardhq.dev/tags), or
[platform](https://shipyardhq.dev/platforms), and compare
[alternatives](https://shipyardhq.dev/alternatives) to tools you already know.

Follow the [leaderboards](https://shipyardhq.dev/leaderboard) to discover ranked
launches and meet the [makers](https://shipyardhq.dev/users) behind them.

## Prepare your launch

Use the [free SEO tools](https://shipyardhq.dev/tools) to work on metadata, social
previews, structured data, sitemaps, and more. The
[launch guides](https://shipyardhq.dev/guides) cover product submissions,
discovery, and getting your listing ready.

## Explore the code

This repository contains the application behind [shipyardhq.dev](https://shipyardhq.dev).
It uses **Next.js 16.4, React 19.3, and TypeScript**, with **PostgreSQL and Prisma**,
**Redis and BullMQ**, **Clerk** for authentication, and **Dodo Payments** for billing.

For local setup, configuration, background workers, and deployment, start with the
[technical guide](docs/technical-guide.md). See [TESTING.md](TESTING.md) for the
test suite and [SECURITY.md](SECURITY.md) for security checks.

## Help improve Shipyard HQ

Found a bug or have an idea? [Open an issue](https://github.com/abhi1693/shipyardhq/issues).
Include what you were trying to do and what you expected to happen. For account or
billing help, contact [support@shipyardhq.dev](mailto:support@shipyardhq.dev).

[About Shipyard HQ](https://shipyardhq.dev/about) · [Editorial policy](https://shipyardhq.dev/editorial-policy) · [Terms](https://shipyardhq.dev/legal/terms) · [Privacy](https://shipyardhq.dev/legal/privacy-policy)

The source repository is public, so signed GitHub artifact attestations remain
enabled and must verify against the exact release source and reusable signer
before GitOps deployment. Private GHCR package visibility does not disable this
source-repository capability.

## Browser telemetry

Faro browser monitoring has been retired. The browser SDK, collector credentials,
private source-map endpoint, and source-map build stage are no longer required.
Production browser source maps remain disabled. Existing application analytics
and backend observability are preserved.

The runtime patches npm's bundled Undici to 6.29.1 so the native image security scan includes its HTTP client fixes.
