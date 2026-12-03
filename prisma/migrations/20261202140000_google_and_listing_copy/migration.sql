-- AlterTable
ALTER TABLE `users` ADD COLUMN `google_sub` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `users_google_sub_key` ON `users`(`google_sub`);

-- AlterTable
ALTER TABLE `properties`
    ADD COLUMN `title_en` VARCHAR(191) NULL,
    ADD COLUMN `title_ne` VARCHAR(191) NULL,
    ADD COLUMN `description_en` TEXT NULL,
    ADD COLUMN `description_ne` TEXT NULL,
    ADD COLUMN `content_locale` VARCHAR(2) NULL,
    ADD COLUMN `translation_status` VARCHAR(191) NULL,
    ADD COLUMN `translation_error` TEXT NULL,
    ADD COLUMN `area_name_en` VARCHAR(191) NULL,
    ADD COLUMN `area_name_ne` VARCHAR(191) NULL;
