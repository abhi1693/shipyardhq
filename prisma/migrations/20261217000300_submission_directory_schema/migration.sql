-- Directory records are managed separately by prisma/seed.submission-directories.ts
-- and the operator CLI. This migration only defines the schema.
BEGIN;

-- CreateEnum
CREATE TYPE "SubmissionDirectoryStatus" AS ENUM ('draft', 'published', 'paused', 'retired');

-- CreateEnum
CREATE TYPE "SubmissionCategory" AS ENUM ('launches', 'software', 'developer_tools', 'ai_tools', 'open_source', 'marketplaces');

-- CreateEnum
CREATE TYPE "SubmissionPricing" AS ENUM ('free', 'freemium', 'paid', 'unknown');

-- CreateEnum
CREATE TYPE "SubmissionLink" AS ENUM ('dofollow', 'nofollow', 'sponsored', 'conditional', 'unknown');

-- CreateEnum
CREATE TYPE "ReciprocalLink" AS ENUM ('required', 'optional', 'none', 'unknown');

-- CreateEnum
CREATE TYPE "SubmissionMethod" AS ENUM ('form', 'account', 'repository', 'email');

-- CreateEnum
CREATE TYPE "SubmissionLinkEvidence" AS ENUM ('unknown', 'example', 'policy', 'free_plan');

-- CreateTable
CREATE TABLE "SubmissionDirectory" (
    "slug" TEXT NOT NULL,
    "status" "SubmissionDirectoryStatus" NOT NULL DEFAULT 'draft',
    "name" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "logo" TEXT,
    "category" "SubmissionCategory" NOT NULL,
    "productTypes" "ProductType"[] NOT NULL,
    "summary" TEXT NOT NULL,
    "eligibility" TEXT NOT NULL,
    "submissionUrl" TEXT NOT NULL,
    "instructionsOnly" BOOLEAN NOT NULL DEFAULT false,
    "sourceUrl" TEXT NOT NULL,
    "method" "SubmissionMethod" NOT NULL,
    "pricing" "SubmissionPricing" NOT NULL DEFAULT 'unknown',
    "priceNote" TEXT NOT NULL,
    "linkType" "SubmissionLink" NOT NULL DEFAULT 'unknown',
    "linkNote" TEXT NOT NULL,
    "linkSourceUrl" TEXT,
    "reciprocal" "ReciprocalLink" NOT NULL DEFAULT 'unknown',
    "requirements" TEXT[] NOT NULL,
    "steps" TEXT[] NOT NULL,
    "review" TEXT NOT NULL,
    "verifiedAt" DATE NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "linkEvidence" "SubmissionLinkEvidence" NOT NULL DEFAULT 'unknown',
    "publishedAt" TIMESTAMPTZ(3),
    "headline" TEXT,
    "searchDescription" TEXT,
    "article" TEXT,
    "cover" TEXT,

    CONSTRAINT "SubmissionDirectory_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "SubmissionDirectoryRating" (
    "directorySlug" TEXT NOT NULL,
    "measuredOn" DATE NOT NULL,
    "rating" DOUBLE PRECISION NOT NULL,
    "version" TEXT NOT NULL DEFAULT 'dr3',

    CONSTRAINT "SubmissionDirectoryRating_pkey" PRIMARY KEY ("directorySlug","measuredOn")
);

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionDirectory_domain_key" ON "SubmissionDirectory"("domain");

-- CreateIndex
CREATE INDEX "SubmissionDirectory_status_category_idx" ON "SubmissionDirectory"("status", "category");

CREATE UNIQUE INDEX "SubmissionDirectory_normalized_domain_key"
  ON "SubmissionDirectory" (regexp_replace("domain", '^www[.]', ''));

-- AddForeignKey
ALTER TABLE "SubmissionDirectoryRating" ADD CONSTRAINT "SubmissionDirectoryRating_directorySlug_fkey" FOREIGN KEY ("directorySlug") REFERENCES "SubmissionDirectory"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- These rows are published to public pages, sitemaps and Markdown.
ALTER TABLE "SubmissionDirectory"
  ADD CONSTRAINT "SubmissionDirectory_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND "slug" <> 'collections'),
  ADD CONSTRAINT "SubmissionDirectory_domain_check" CHECK ("domain" = lower("domain") AND "domain" ~ '^[a-z0-9.-]+[.][a-z]+$'),
  ADD CONSTRAINT "SubmissionDirectory_urls_check" CHECK (
    "submissionUrl" LIKE 'https://%' AND "sourceUrl" LIKE 'https://%'
    AND ("linkSourceUrl" IS NULL OR "linkSourceUrl" LIKE 'https://%')
  ),
  ADD CONSTRAINT "SubmissionDirectory_media_check" CHECK (
    ("logo" IS NULL OR "logo" ~ '^directories/logos/[a-f0-9]{64}[.]webp$')
    AND ("cover" IS NULL OR "cover" ~ '^directories/covers/[a-f0-9]{64}[.]webp$')
  ),
  ADD CONSTRAINT "SubmissionDirectory_link_source_check" CHECK (
    ("linkEvidence" = 'unknown') = ("linkSourceUrl" IS NULL)
    AND ("linkEvidence" <> 'free_plan' OR "pricing" IN ('free', 'freemium'))
  ),
  ADD CONSTRAINT "SubmissionDirectory_published_at_check" CHECK (
    "status" <> 'published' OR "publishedAt" IS NOT NULL
  ),
  ADD CONSTRAINT "SubmissionDirectory_evidence_check" CHECK ("linkType" = 'unknown' OR "linkSourceUrl" IS NOT NULL),
  ADD CONSTRAINT "SubmissionDirectory_guide_check" CHECK (
    cardinality("requirements") > 0 AND cardinality("steps") > 0 AND cardinality("productTypes") > 0
  );

ALTER TABLE "SubmissionDirectoryRating"
  ADD CONSTRAINT "SubmissionDirectoryRating_range_check" CHECK ("rating" BETWEEN 0 AND 100);

COMMIT;
