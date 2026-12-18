/*
  Warnings:

  - You are about to drop the column `additionalConditionsSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `domainAuthoritySnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `domainRatingSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `monthlyTrafficSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `originalContentWritingIncluded` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `originalDeliveryTimeDays` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `originalHomepageLinkAvailable` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `originalLinkType` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `originalMaximumLinks` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `publishingGuidelinesSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `requestedDeliveryTimeDays` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `requestedHomepageLinkAvailable` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `requestedLinkType` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `requestedNumberOfLinks` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `revisedDeliveryTimeDays` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `revisedHomepageLinkAvailable` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `revisedLinkType` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `revisedNumberOfLinks` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `serviceDescriptionSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `targetAudienceCountrySnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `websiteDescriptionSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `websiteLanguageSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `websiteNicheSnapshot` on the `collaboration_requests` table. All the data in the column will be lost.
  - You are about to drop the `collaboration_messages` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `collaboration_messages` DROP FOREIGN KEY `collaboration_messages_collaborationRequestId_fkey`;

-- DropForeignKey
ALTER TABLE `collaboration_messages` DROP FOREIGN KEY `collaboration_messages_senderId_fkey`;

-- AlterTable
ALTER TABLE `collaboration_requests` DROP COLUMN `additionalConditionsSnapshot`,
    DROP COLUMN `domainAuthoritySnapshot`,
    DROP COLUMN `domainRatingSnapshot`,
    DROP COLUMN `monthlyTrafficSnapshot`,
    DROP COLUMN `originalContentWritingIncluded`,
    DROP COLUMN `originalDeliveryTimeDays`,
    DROP COLUMN `originalHomepageLinkAvailable`,
    DROP COLUMN `originalLinkType`,
    DROP COLUMN `originalMaximumLinks`,
    DROP COLUMN `publishingGuidelinesSnapshot`,
    DROP COLUMN `requestedDeliveryTimeDays`,
    DROP COLUMN `requestedHomepageLinkAvailable`,
    DROP COLUMN `requestedLinkType`,
    DROP COLUMN `requestedNumberOfLinks`,
    DROP COLUMN `revisedDeliveryTimeDays`,
    DROP COLUMN `revisedHomepageLinkAvailable`,
    DROP COLUMN `revisedLinkType`,
    DROP COLUMN `revisedNumberOfLinks`,
    DROP COLUMN `serviceDescriptionSnapshot`,
    DROP COLUMN `targetAudienceCountrySnapshot`,
    DROP COLUMN `websiteDescriptionSnapshot`,
    DROP COLUMN `websiteLanguageSnapshot`,
    DROP COLUMN `websiteNicheSnapshot`;

-- AlterTable
ALTER TABLE `google_search_console_integrations` ADD COLUMN `discoveredProperties` JSON NOT NULL,
    ADD COLUMN `googleAccountEmail` VARCHAR(191) NULL,
    ADD COLUMN `googleAccountName` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `publisher_websites` ADD COLUMN `shareSearchConsoleDetails` BOOLEAN NOT NULL DEFAULT false;

-- DropTable
DROP TABLE `collaboration_messages`;
