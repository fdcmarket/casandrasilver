/*
  Warnings:

  - Added the required column `discount` to the `sale_items` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `customers` ADD COLUMN `customer_no` INTEGER NULL;

-- AlterTable
ALTER TABLE `menus` ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `deleted_at` DATETIME(3) NULL,
    ADD COLUMN `updated_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `roles` ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `deleted_at` DATETIME(3) NULL,
    ADD COLUMN `updated_at` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `sale_items` ADD COLUMN `discount` DECIMAL(12, 2) NOT NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `user_no` VARCHAR(191) NULL;

-- AddForeignKey
ALTER TABLE `service_transactions` ADD CONSTRAINT `service_transactions_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
