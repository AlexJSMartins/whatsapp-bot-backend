/*
  Warnings:

  - You are about to drop the column `ack` on the `messages` table. All the data in the column will be lost.
  - You are about to drop the column `fromMe` on the `messages` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `tenants` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[tenant_id,waId]` on the table `contacts` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[phone_number_id]` on the table `tenants` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "MessageRole" AS ENUM ('USER', 'MODEL');

-- CreateEnum
CREATE TYPE "BotStatus" AS ENUM ('ACTIVE', 'PAUSED');

-- AlterTable
ALTER TABLE "contacts" ADD COLUMN     "bot_status" "BotStatus" DEFAULT 'ACTIVE',
ADD COLUMN     "current_product_id" TEXT,
ADD COLUMN     "current_step" INTEGER DEFAULT 1,
ADD COLUMN     "last_message_at" TIMESTAMP(3),
ADD COLUMN     "last_user_message" TEXT,
ADD COLUMN     "main_funnel_executed" BOOLEAN DEFAULT false,
ADD COLUMN     "profile_pic" TEXT,
ADD COLUMN     "status" TEXT DEFAULT 'WAITING_GEMINI';

-- AlterTable
ALTER TABLE "messages" DROP COLUMN "ack",
DROP COLUMN "fromMe",
ADD COLUMN     "media_url" TEXT,
ADD COLUMN     "mime_type" TEXT,
ADD COLUMN     "role" "MessageRole" NOT NULL DEFAULT 'USER',
ADD COLUMN     "status" TEXT,
ADD COLUMN     "type" TEXT DEFAULT 'text';

-- AlterTable
ALTER TABLE "tenants" DROP COLUMN "phone",
ADD COLUMN     "bot_name" TEXT,
ADD COLUMN     "company_name" TEXT,
ADD COLUMN     "geminiPromptTemplate" TEXT,
ADD COLUMN     "gemini_api_key" TEXT,
ADD COLUMN     "meta_access_token" TEXT,
ADD COLUMN     "phone_number_id" TEXT,
ADD COLUMN     "sales_page_url" TEXT;

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "checkout_url" TEXT,
    "benefits" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sales_funnel" JSONB,
    "triggered_funnels" JSONB,
    "tenant_id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processed_messages" (
    "wamid" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "processed_messages_pkey" PRIMARY KEY ("wamid")
);

-- CreateIndex
CREATE UNIQUE INDEX "contacts_tenant_id_waId_key" ON "contacts"("tenant_id", "waId");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_phone_number_id_key" ON "tenants"("phone_number_id");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
