CREATE TABLE `google_search_console_integrations` (
    `id` VARCHAR(191) NOT NULL,
    `publisherProfileId` VARCHAR(191) NOT NULL,
    `encryptedRefreshToken` TEXT NOT NULL,
    `connectedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSyncedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `google_search_console_integrations_publisherProfileId_key` (`publisherProfileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `google_search_console_metrics` (
    `id` VARCHAR(191) NOT NULL,
    `publisherWebsiteId` VARCHAR(191) NOT NULL,
    `propertyUrl` VARCHAR(512) NOT NULL,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `clickThroughRate` DOUBLE NOT NULL,
    `averagePosition` DOUBLE NOT NULL,
    `lastSyncedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `google_search_console_metrics_lastSyncedAt_idx` (`lastSyncedAt`),
    UNIQUE INDEX `google_search_console_metrics_publisherWebsiteId_key` (`publisherWebsiteId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `google_search_console_integrations`
    ADD CONSTRAINT `google_search_console_integrations_publisherProfileId_fkey`
    FOREIGN KEY (`publisherProfileId`) REFERENCES `publisher_profiles` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `google_search_console_metrics`
    ADD CONSTRAINT `google_search_console_metrics_publisherWebsiteId_fkey`
    FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;