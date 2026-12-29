-- CreateTable
CREATE TABLE `notification_preferences` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `liveLinkEmail` BOOLEAN NOT NULL DEFAULT true,
    `liveLinkApp` BOOLEAN NOT NULL DEFAULT true,
    `offerReplyEmail` BOOLEAN NOT NULL DEFAULT true,
    `offerReplyApp` BOOLEAN NOT NULL DEFAULT true,
    `dueOrderEmail` BOOLEAN NOT NULL DEFAULT true,
    `dueOrderApp` BOOLEAN NOT NULL DEFAULT true,
    `messageEmail` BOOLEAN NOT NULL DEFAULT false,
    `messageApp` BOOLEAN NOT NULL DEFAULT true,
    `paymentEmail` BOOLEAN NOT NULL DEFAULT true,
    `paymentApp` BOOLEAN NOT NULL DEFAULT true,
    `newWebsiteEmail` BOOLEAN NOT NULL DEFAULT false,
    `newWebsiteApp` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notification_preferences_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `type` VARCHAR(64) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `body` TEXT NOT NULL,
    `href` VARCHAR(512) NULL,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifications_userId_readAt_createdAt_idx`(`userId`, `readAt`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notification_preferences` ADD CONSTRAINT `notification_preferences_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
