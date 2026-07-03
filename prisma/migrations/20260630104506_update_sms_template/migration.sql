/*
  Warnings:

  - A unique constraint covering the columns `[shop,name]` on the table `SmsTemplate` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "SmsTemplate_shop_key";

-- CreateIndex
CREATE UNIQUE INDEX "SmsTemplate_shop_name_key" ON "SmsTemplate"("shop", "name");
