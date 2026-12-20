-- A display token is valid only for the campaign that issued it. A random
-- private key per campaign works across replicas without browser identifiers.
ALTER TABLE "AdCampaign" ADD COLUMN "displayKey" UUID NOT NULL DEFAULT gen_random_uuid();
