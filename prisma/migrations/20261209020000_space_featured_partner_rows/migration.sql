UPDATE "Plan" p
SET "slug" = slots.slug, "name" = 'Featured partner after product ' || slots.position,
    "description" = 'Seven days in the homepage launch grid after product ' || slots.position || '.',
    "updatedAt" = now()
FROM (VALUES ('featured-partner-12', 'featured-partner-row-2', 28),
             ('featured-partner-20', 'featured-partner-row-3', 52),
             ('featured-partner-30', 'featured-partner-row-4', 76)) AS slots(previous_slug, slug, position)
WHERE p."slug" = slots.previous_slug;
