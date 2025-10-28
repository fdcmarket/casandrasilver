-- AlterTable
ALTER TABLE `orders` ADD COLUMN `dp_bank_id` VARCHAR(191) NULL,
    ADD COLUMN `dp_paid_amount` DECIMAL(12, 2) NULL,
    ADD COLUMN `dp_payment_type_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `purchase_items` ADD COLUMN `is_taken_by_owner` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `purchases` ADD COLUMN `bank_id` VARCHAR(191) NULL,
    ADD COLUMN `paid_amount` DECIMAL(12, 2) NULL,
    ADD COLUMN `payment_date` DATETIME(3) NULL,
    ADD COLUMN `payment_type_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `sales` ADD COLUMN `bank_id` VARCHAR(191) NULL,
    ADD COLUMN `change_amount` DECIMAL(12, 2) NULL,
    ADD COLUMN `paid_amount` DECIMAL(12, 2) NULL,
    ADD COLUMN `payment_date` DATETIME(3) NULL,
    ADD COLUMN `payment_type_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `service_transactions` ADD COLUMN `bank_id` VARCHAR(191) NULL,
    ADD COLUMN `change_amount` DECIMAL(12, 2) NULL,
    ADD COLUMN `paid_amount` DECIMAL(12, 2) NULL,
    ADD COLUMN `payment_date` DATETIME(3) NULL,
    ADD COLUMN `payment_type_id` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `master_jenis_pembayaran` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `isTransfer` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `master_jenis_pembayaran_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `master_banks` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `account_no` VARCHAR(191) NOT NULL,
    `account_name` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NULL,
    `deleted_at` DATETIME(3) NULL,
    `paymentTypeId` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `master_banks_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `purchases` ADD CONSTRAINT `purchases_payment_type_id_fkey` FOREIGN KEY (`payment_type_id`) REFERENCES `master_jenis_pembayaran`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchases` ADD CONSTRAINT `purchases_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `master_banks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_payment_type_id_fkey` FOREIGN KEY (`payment_type_id`) REFERENCES `master_jenis_pembayaran`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `master_banks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_dp_payment_type_id_fkey` FOREIGN KEY (`dp_payment_type_id`) REFERENCES `master_jenis_pembayaran`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_dp_bank_id_fkey` FOREIGN KEY (`dp_bank_id`) REFERENCES `master_banks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_transactions` ADD CONSTRAINT `service_transactions_payment_type_id_fkey` FOREIGN KEY (`payment_type_id`) REFERENCES `master_jenis_pembayaran`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_transactions` ADD CONSTRAINT `service_transactions_bank_id_fkey` FOREIGN KEY (`bank_id`) REFERENCES `master_banks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `master_banks` ADD CONSTRAINT `master_banks_paymentTypeId_fkey` FOREIGN KEY (`paymentTypeId`) REFERENCES `master_jenis_pembayaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
