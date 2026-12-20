BEGIN;
-- Existing interviews and articles keep their content. New articles use the
-- unique CommerceUse relation instead of deriving a key from a plan period.
LOCK TABLE "BlogPost" IN ACCESS EXCLUSIVE MODE;
CREATE TABLE retired_billing."ArticleAllowance" AS
  SELECT id, allowance FROM "BlogPost" WHERE "commerceUseId" IS NULL;
ALTER TABLE "BlogPost" DROP COLUMN allowance;
COMMIT;
