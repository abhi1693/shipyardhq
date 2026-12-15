-- Keep this statement in its own migration so PostgreSQL can build the index outside a transaction.
CREATE INDEX CONCURRENTLY "Product_userId_updatedAt_id_idx" ON "Product" ("userId", "updatedAt", "id");
