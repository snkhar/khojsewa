ALTER TABLE `user_profiles` ADD COLUMN `marketing_email` BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE `notifications` ADD COLUMN `dismissed_at` DATETIME(3) NULL;
CREATE INDEX `notifications_user_id_dismissed_at_idx` ON `notifications`(`user_id`, `dismissed_at`);

CREATE TABLE `notification_provider_settings` (
  `kind` VARCHAR(191) NOT NULL,
  `config` TEXT NOT NULL,
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`kind`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `notification_preferences` (
  `event` VARCHAR(191) NOT NULL,
  `in_app` BOOLEAN NOT NULL DEFAULT true,
  `email` BOOLEAN NOT NULL DEFAULT true,
  `sms` BOOLEAN NOT NULL DEFAULT false,
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`event`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `notification_templates` (
  `id` VARCHAR(191) NOT NULL,
  `event` VARCHAR(191) NOT NULL,
  `channel` VARCHAR(191) NOT NULL,
  `locale` VARCHAR(191) NOT NULL DEFAULT 'ne',
  `subject` VARCHAR(191) NOT NULL DEFAULT '',
  `body` TEXT NOT NULL,
  `enabled` BOOLEAN NOT NULL DEFAULT true,
  `updated_at` DATETIME(3) NOT NULL,
  UNIQUE INDEX `notification_templates_event_channel_locale_key`(`event`, `channel`, `locale`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `notification_jobs` (
  `id` VARCHAR(191) NOT NULL,
  `user_id` VARCHAR(191) NULL,
  `event` VARCHAR(191) NOT NULL,
  `channel` VARCHAR(191) NOT NULL,
  `recipient` VARCHAR(191) NOT NULL,
  `payload` TEXT NOT NULL,
  `status` ENUM('QUEUED', 'PROCESSING', 'ACCEPTED', 'DELIVERED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'QUEUED',
  `attempts` INTEGER NOT NULL DEFAULT 0,
  `max_attempts` INTEGER NOT NULL DEFAULT 4,
  `next_run_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `idempotency_key` VARCHAR(191) NOT NULL,
  `last_error` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  UNIQUE INDEX `notification_jobs_idempotency_key_key`(`idempotency_key`),
  INDEX `notification_jobs_status_next_run_at_idx`(`status`, `next_run_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `notification_delivery_logs` (
  `id` VARCHAR(191) NOT NULL,
  `job_id` VARCHAR(191) NULL,
  `event` VARCHAR(191) NOT NULL,
  `recipient` VARCHAR(191) NOT NULL,
  `channel` VARCHAR(191) NOT NULL,
  `template_name` VARCHAR(191) NOT NULL DEFAULT '',
  `provider` VARCHAR(191) NOT NULL,
  `status` ENUM('QUEUED', 'PROCESSING', 'ACCEPTED', 'DELIVERED', 'FAILED', 'CANCELLED') NOT NULL,
  `provider_message_id` VARCHAR(191) NULL,
  `error` TEXT NULL,
  `attempt` INTEGER NOT NULL DEFAULT 1,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `notification_delivery_logs_status_created_at_idx`(`status`, `created_at`),
  INDEX `notification_delivery_logs_channel_created_at_idx`(`channel`, `created_at`),
  INDEX `notification_delivery_logs_recipient_idx`(`recipient`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `notification_delivery_logs` ADD CONSTRAINT `notification_delivery_logs_job_id_fkey` FOREIGN KEY (`job_id`) REFERENCES `notification_jobs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
