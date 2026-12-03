CREATE TABLE `property_seo` (
  `property_id` VARCHAR(191) NOT NULL,
  `title_en` VARCHAR(191) NULL,
  `title_ne` VARCHAR(191) NULL,
  `description_en` TEXT NULL,
  `description_ne` TEXT NULL,
  `canonical` VARCHAR(191) NULL,
  `noindex` BOOLEAN NOT NULL DEFAULT false,
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`property_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `property_seo` ADD CONSTRAINT `property_seo_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE `seo_settings` (
  `kind` VARCHAR(191) NOT NULL,
  `config` TEXT NOT NULL,
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`kind`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
