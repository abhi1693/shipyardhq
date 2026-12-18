-- CreateEnum
CREATE TYPE "BlogStage" AS ENUM ('research', 'interview', 'drafting', 'editing', 'reviewing', 'human', 'approved');

-- CreateTable
CREATE TABLE "BlogPost" (
    "allowance" TEXT NOT NULL,
    "byline" TEXT NOT NULL,
    "original" TEXT,
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "stage" "BlogStage" NOT NULL DEFAULT 'research',
    "version" INTEGER NOT NULL DEFAULT 1,
    "brief" JSONB,
    "answers" TEXT[],
    "draft" JSONB,
    "published" JSONB,
    "publishedAt" TIMESTAMP(3),
    "revisedAt" TIMESTAMP(3),
    "reviewerId" TEXT,
    "feedback" TEXT,
    "leaseUntil" TIMESTAMP(3),
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlogPost_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BlogPost_allowance_key" ON "BlogPost"("allowance");

-- CreateIndex
CREATE INDEX "BlogPost_productId_createdAt_idx" ON "BlogPost"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "BlogPost_stage_leaseUntil_idx" ON "BlogPost"("stage", "leaseUntil");

-- CreateIndex
CREATE INDEX "BlogPost_publishedAt_idx" ON "BlogPost"("publishedAt");

-- AddForeignKey
ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

