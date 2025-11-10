/*
  Warnings:

  - Added the required column `onboarding_date` to the `vehicle` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable: Add columns as nullable first
ALTER TABLE "vehicle" ADD COLUMN "offboarding_date" DATE;
ALTER TABLE "vehicle" ADD COLUMN "onboarding_date" DATE;

-- Update existing records: Set onboarding_date to created_at date for existing vehicles
UPDATE "vehicle" SET "onboarding_date" = DATE("created_at") WHERE "onboarding_date" IS NULL;

-- Make onboarding_date NOT NULL after setting values
ALTER TABLE "vehicle" ALTER COLUMN "onboarding_date" SET NOT NULL;
