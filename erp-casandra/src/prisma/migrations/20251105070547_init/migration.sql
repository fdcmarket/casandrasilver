/*
  Warnings:

  - Added the required column `name` to the `receivables` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `receivables` ADD COLUMN `name` VARCHAR(191) NOT NULL;

-- CreateTable
CREATE TABLE `order_payment_history` (
    `id` VARCHAR(191) NOT NULL,
    `order_id` VARCHAR(191) NOT NULL,
    `payment_amount` DECIMAL(12, 2) NOT NULL,
    `payment_date` DATETIME(3) NOT NULL,
    `payment_type_id` VARCHAR(191) NULL,
    `bank_id` VARCHAR(191) NULL,
    `remaining_amount` DECIMAL(12, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `order_payment_history` ADD CONSTRAINT `order_payment_history_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_payment_history` ADD CONSTRAINT `order_payment_history_payment_type_id_fkey` FOREIGN KEY (`payment_type_id`) REFERENCES `master_jenis_pembayaran`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_payment_history` ADD CONSTRAINT `order_payment_history_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `master_banks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
