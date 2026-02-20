/*
  Warnings:

  - A unique constraint covering the columns `[api_key]` on the table `tenants` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "api_key" TEXT,
ADD COLUMN     "webhook_url" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "tenants_api_key_key" ON "tenants"("api_key");
