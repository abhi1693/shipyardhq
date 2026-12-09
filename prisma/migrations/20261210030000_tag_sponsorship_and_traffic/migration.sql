ALTER TYPE "AnalyticsIngestionJob" ADD VALUE 'tag_page_traffic_daily';

INSERT INTO "PlanFeature" ("id", "key", "name", "displayName", "description", "createdAt", "updatedAt")
VALUES ('plan_feature_tag_sponsor', 'tagSponsor', 'Tag sponsorship', 'Tag sponsor slot',
        'Makes a published product eligible for the sponsor slot on matching tag pages during its active placement.', now(), now())
ON CONFLICT ("key") DO NOTHING;
