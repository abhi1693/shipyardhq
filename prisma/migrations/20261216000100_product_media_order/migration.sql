-- Keep this statement in its own migration so PostgreSQL can build the index outside a transaction.
CREATE INDEX CONCURRENTLY "ProductMedia_productId_createdAt_id_idx" ON "ProductMedia" ("productId", "createdAt", "id");
