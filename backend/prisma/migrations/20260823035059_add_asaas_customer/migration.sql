/*
  Warnings:

  - A unique constraint covering the columns `[gateway_plan_id]` on the table `saas_plans` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "saas_plans" ADD COLUMN     "gateway_plan_id" TEXT;

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "asaas_customer_id" TEXT,
ADD COLUMN     "asaas_subscription_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "saas_plans_gateway_plan_id_key" ON "saas_plans"("gateway_plan_id");
