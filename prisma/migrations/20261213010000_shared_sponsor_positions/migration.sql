-- Preserve existing paid assignments and allow multiple purchases of each position.
ALTER TABLE "PlacementReservation"
  DROP CONSTRAINT "PlacementReservation_pkey",
  ADD CONSTRAINT "PlacementReservation_pkey" PRIMARY KEY ("bookingId", "slot"),
  DROP COLUMN "holdUntil",
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
DROP INDEX "PlacementReservation_bookingId_idx";
CREATE INDEX "PlacementReservation_slot_idx" ON "PlacementReservation"("slot");
