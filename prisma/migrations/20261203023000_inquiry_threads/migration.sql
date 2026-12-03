ALTER TABLE `property_inquiries`
  ADD COLUMN `reference` VARCHAR(32) NULL,
  ADD COLUMN `status` ENUM('NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED') NOT NULL DEFAULT 'NEW',
  ADD COLUMN `preferred_contact` ENUM('MESSAGES', 'PHONE', 'EMAIL', 'WHATSAPP') NOT NULL DEFAULT 'MESSAGES',
  ADD COLUMN `flagged` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `closed_at` DATETIME(3) NULL,
  ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

UPDATE `property_inquiries`
SET `reference` = CONCAT('KS', DATE_FORMAT(`created_at`, '%Y%m%d'), '-', UPPER(SUBSTRING(REPLACE(`id`, '-', ''), 1, 4)))
WHERE `reference` IS NULL;

ALTER TABLE `property_inquiries`
  MODIFY `reference` VARCHAR(32) NOT NULL,
  ADD UNIQUE INDEX `property_inquiries_reference_key`(`reference`),
  ADD INDEX `property_inquiries_status_idx`(`status`),
  ADD INDEX `property_inquiries_updated_at_idx`(`updated_at`);

CREATE TABLE `inquiry_messages` (
  `id` VARCHAR(191) NOT NULL,
  `inquiry_id` VARCHAR(191) NOT NULL,
  `sender_id` VARCHAR(191) NOT NULL,
  `body` TEXT NOT NULL,
  `read_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `inquiry_messages_inquiry_id_created_at_idx`(`inquiry_id`, `created_at`),
  CONSTRAINT `inquiry_messages_inquiry_id_fkey` FOREIGN KEY (`inquiry_id`) REFERENCES `property_inquiries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `inquiry_messages_sender_id_fkey` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `inquiry_messages` (`id`, `inquiry_id`, `sender_id`, `body`, `created_at`)
SELECT CONCAT('legacy', `id`), `id`, `user_id`, `message`, `created_at`
FROM `property_inquiries`;
