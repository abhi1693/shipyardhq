-- Search priority competes for one slot, and only among organic matches.
INSERT INTO "CommerceOffer" (sku, "priceCents", units, days, capacity, "updatedAt")
VALUES ('search', 900, 1, 7, 25, NOW());
