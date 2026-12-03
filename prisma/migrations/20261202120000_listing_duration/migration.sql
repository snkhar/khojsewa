-- AlterTable
ALTER TABLE `properties` ADD COLUMN `duration_days` INTEGER NULL;

-- CreateIndex
CREATE INDEX `properties_status_expires_at_idx` ON `properties`(`status`, `expires_at`);

-- CreateTable
CREATE TABLE `property_renewals` (
    `id` VARCHAR(191) NOT NULL,
    `property_id` VARCHAR(191) NOT NULL,
    `actor_id` VARCHAR(191) NOT NULL,
    `duration_days` INTEGER NOT NULL,
    `previous_expires_at` DATETIME(3) NULL,
    `expires_at` DATETIME(3) NULL,
    `outcome` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `property_renewals_property_id_created_at_idx`(`property_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `property_renewals` ADD CONSTRAINT `property_renewals_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
