ALTER TABLE `order_messages`
    ADD COLUMN `readAt` DATETIME(3) NULL,
    ADD INDEX `order_messages_readAt_createdAt_idx`(`readAt`, `createdAt`);

CREATE TABLE `notification_dispatches` (
    `id` VARCHAR(191) NOT NULL,
    `eventKey` VARCHAR(512) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `notification_dispatches_eventKey_key`(`eventKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;