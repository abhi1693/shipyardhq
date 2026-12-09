BEGIN;

INSERT INTO "PlanFeature" ("id", "key", "name", "displayName", "description", "createdAt", "updatedAt")
VALUES (
  'plan_feature_category_sponsor', 'categorySponsor', 'Category sponsorship',
  'Category sponsor slot', 'Makes a published product eligible for a category sponsor slot while its placement is active.',
  now(), now()
)
ON CONFLICT ("key") DO NOTHING;

COMMIT;
