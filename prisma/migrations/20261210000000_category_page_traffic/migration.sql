ALTER TYPE "AnalyticsIngestionJob" ADD VALUE 'category_page_traffic_daily';

CREATE TABLE "CategoryPageTrafficDaily" (
    "path" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "pageLoads" INTEGER NOT NULL,
    "visits" INTEGER NOT NULL,
    CONSTRAINT "CategoryPageTrafficDaily_pkey" PRIMARY KEY ("path", "date")
);
