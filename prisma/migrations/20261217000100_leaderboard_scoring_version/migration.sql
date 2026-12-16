-- Legacy snapshots can mix versions after per-product refreshes. Only a full
-- recomputation can certify the scoring rules for the entire period.
ALTER TABLE "LeaderboardRun" ADD COLUMN "scoringVersion" INTEGER;
