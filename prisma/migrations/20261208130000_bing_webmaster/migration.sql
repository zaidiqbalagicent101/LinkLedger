CREATE TABLE `bing_webmaster_integrations` (
    `id` VARCHAR(191) NOT NULL,
    `publisherProfileId` VARCHAR(191) NOT NULL,
    `encryptedApiKey` TEXT NOT NULL,
    `connectedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSyncedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `bing_webmaster_integrations_publisherProfileId_key` (`publisherProfileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `bing_webmaster_metrics` (
    `id` VARCHAR(191) NOT NULL,
    `publisherWebsiteId` VARCHAR(191) NOT NULL,
    `propertyUrl` VARCHAR(512) NOT NULL,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `clickThroughRate` DOUBLE NOT NULL,
    `averagePosition` DOUBLE NOT NULL,
    `dailyTrend` JSON NOT NULL,
    `topQueries` JSON NOT NULL,
    `topPages` JSON NOT NULL,
    `lastSyncedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `bing_webmaster_metrics_publisherWebsiteId_key` (`publisherWebsiteId`),
    INDEX `bing_webmaster_metrics_lastSyncedAt_idx` (`lastSyncedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `bing_webmaster_integrations`
    ADD CONSTRAINT `bing_webmaster_integrations_publisherProfileId_fkey`
    FOREIGN KEY (`publisherProfileId`) REFERENCES `publisher_profiles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `bing_webmaster_metrics`
    ADD CONSTRAINT `bing_webmaster_metrics_publisherWebsiteId_fkey`
    FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
