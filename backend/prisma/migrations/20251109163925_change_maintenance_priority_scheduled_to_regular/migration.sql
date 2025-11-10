-- AlterEnum: Change MaintenancePriority from 'scheduled' to 'regular'

-- Step 1: Create new enum with correct values (regular and emergency)
CREATE TYPE "MaintenancePriority_new" AS ENUM ('regular', 'emergency');

-- Step 2: Alter column to use new enum, mapping 'scheduled' to 'regular'
ALTER TABLE "maintenance" ALTER COLUMN "priority" DROP DEFAULT;
ALTER TABLE "maintenance"
  ALTER COLUMN "priority" TYPE "MaintenancePriority_new"
  USING (
    CASE
      WHEN "priority"::text = 'scheduled' THEN 'regular'::"MaintenancePriority_new"
      ELSE "priority"::text::"MaintenancePriority_new"
    END
  );
ALTER TABLE "maintenance" ALTER COLUMN "priority" SET DEFAULT 'regular';

-- Step 3: Drop old enum and rename new one
DROP TYPE "MaintenancePriority";
ALTER TYPE "MaintenancePriority_new" RENAME TO "MaintenancePriority";
