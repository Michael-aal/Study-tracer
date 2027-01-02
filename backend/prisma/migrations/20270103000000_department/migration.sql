ALTER TABLE "users" ADD COLUMN "department" VARCHAR(160);

UPDATE "users"
SET "department" = "programme"
WHERE "department" IS NULL
  AND "education_track" = 'HIGHER'
  AND "programme" IS NOT NULL;

UPDATE "users"
SET "department" = 'General'
WHERE "department" IS NULL;
