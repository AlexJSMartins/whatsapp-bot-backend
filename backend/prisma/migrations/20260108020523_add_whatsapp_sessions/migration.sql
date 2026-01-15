/*
  Warnings:

  - You are about to drop the column `meta_access_token` on the `tenants` table. All the data in the column will be lost.
  - You are about to drop the column `meta_verify_token` on the `tenants` table. All the data in the column will be lost.
  - You are about to drop the column `phone_number_id` on the `tenants` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[whatsapp_session_id]` on the table `tenants` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "tenants_phone_number_id_key";

-- AlterTable
ALTER TABLE "tenants" DROP COLUMN "meta_access_token",
DROP COLUMN "meta_verify_token",
DROP COLUMN "phone_number_id",
ADD COLUMN     "internal_name" TEXT,
ADD COLUMN     "whatsapp_session_id" TEXT;

-- CreateTable
CREATE TABLE "whatsapp_sessions" (
    "id" TEXT NOT NULL,
    "phone_number_id" TEXT NOT NULL,
    "waba_id" TEXT NOT NULL,
    "access_token" TEXT NOT NULL,
    "verify_token" TEXT,
    "name" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CONNECTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "whatsapp_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_sessions_phone_number_id_key" ON "whatsapp_sessions"("phone_number_id");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_whatsapp_session_id_key" ON "tenants"("whatsapp_session_id");

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_whatsapp_session_id_fkey" FOREIGN KEY ("whatsapp_session_id") REFERENCES "whatsapp_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
