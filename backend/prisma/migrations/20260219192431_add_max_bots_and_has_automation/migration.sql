-- AlterTable
ALTER TABLE "saas_plans" ADD COLUMN     "has_automation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "max_bots" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "has_automation" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "max_bots" INTEGER NOT NULL DEFAULT 1;
