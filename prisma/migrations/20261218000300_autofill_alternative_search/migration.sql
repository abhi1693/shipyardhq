-- Keep the expression identical to productMatches. Build without blocking catalog writes.
CREATE INDEX CONCURRENTLY "AlternativeProduct_autofill_search_idx"
ON "AlternativeProduct" USING GIN (to_tsvector('english', name || ' ' || left(description, 500)));
