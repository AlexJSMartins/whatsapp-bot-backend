-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "kiwifyId" TEXT,
ADD COLUMN     "planType" TEXT NOT NULL DEFAULT 'FREE',
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'TRIAL';
