-- A paid relaunch can happen today or on any future UTC date.
-- The existing ProductLaunch_scheduled and payment indexes still prevent
-- competing bookings and duplicate fulfillment of a checkout.
DROP INDEX "ProductLaunch_week";
