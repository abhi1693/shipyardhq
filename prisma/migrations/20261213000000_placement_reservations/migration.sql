-- CreateTable
CREATE TABLE "PlacementReservation" (
    "slot" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "grantId" TEXT,
    "holdUntil" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlacementReservation_pkey" PRIMARY KEY ("slot")
);

-- CreateIndex
CREATE INDEX "PlacementReservation_bookingId_idx" ON "PlacementReservation"("bookingId");

-- CreateIndex
CREATE INDEX "PlacementReservation_productId_idx" ON "PlacementReservation"("productId");

-- CreateIndex
CREATE INDEX "PlacementReservation_grantId_idx" ON "PlacementReservation"("grantId");

-- AddForeignKey
ALTER TABLE "PlacementReservation" ADD CONSTRAINT "PlacementReservation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlacementReservation" ADD CONSTRAINT "PlacementReservation_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlacementReservation" ADD CONSTRAINT "PlacementReservation_grantId_fkey" FOREIGN KEY ("grantId") REFERENCES "ProductPlanGrant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
