-- AlterTable: Split driver address into structured fields
-- This migration preserves existing address data by moving it to address_line1

-- Add new address columns
ALTER TABLE "driver" ADD COLUMN "address_line1" VARCHAR(255);
ALTER TABLE "driver" ADD COLUMN "city" VARCHAR(100);
ALTER TABLE "driver" ADD COLUMN "state" VARCHAR(100);
ALTER TABLE "driver" ADD COLUMN "country" VARCHAR(100) DEFAULT 'United States';
ALTER TABLE "driver" ADD COLUMN "zip_code" VARCHAR(20);

-- Migrate existing address data to address_line1
UPDATE "driver" SET "address_line1" = "address" WHERE "address" IS NOT NULL;

-- Drop the old address column
ALTER TABLE "driver" DROP COLUMN "address";
