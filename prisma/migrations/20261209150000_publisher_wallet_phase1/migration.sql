CREATE TABLE `publisher_wallets` (
  `id` VARCHAR(191) NOT NULL,
  `publisherId` VARCHAR(191) NOT NULL,
  `currency` CHAR(3) NOT NULL,
  `availableBalance` DECIMAL(18, 3) NOT NULL DEFAULT 0,
  `pendingBalance` DECIMAL(18, 3) NOT NULL DEFAULT 0,
  `onHoldBalance` DECIMAL(18, 3) NOT NULL DEFAULT 0,
  `totalEarned` DECIMAL(18, 3) NOT NULL DEFAULT 0,
  `totalWithdrawn` DECIMAL(18, 3) NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `publisher_wallets_publisherId_currency_key` (`publisherId`, `currency`),
  INDEX `publisher_wallets_publisherId_updatedAt_idx` (`publisherId`, `updatedAt`),
  CONSTRAINT `publisher_wallets_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `payout_requests` (
  `id` VARCHAR(191) NOT NULL,
  `publisherId` VARCHAR(191) NOT NULL,
  `walletId` VARCHAR(191) NOT NULL,
  `amount` DECIMAL(18, 3) NOT NULL,
  `currency` CHAR(3) NOT NULL,
  `status` ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'ON_HOLD', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `stripeTransferId` VARCHAR(191) NULL,
  `stripePayoutId` VARCHAR(191) NULL,
  `failureReason` TEXT NULL,
  `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `processedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `payout_requests_stripeTransferId_key` (`stripeTransferId`),
  UNIQUE INDEX `payout_requests_stripePayoutId_key` (`stripePayoutId`),
  INDEX `payout_requests_publisherId_createdAt_idx` (`publisherId`, `createdAt`),
  INDEX `payout_requests_walletId_status_createdAt_idx` (`walletId`, `status`, `createdAt`),
  INDEX `payout_requests_status_createdAt_idx` (`status`, `createdAt`),
  CONSTRAINT `payout_requests_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `payout_requests_walletId_fkey` FOREIGN KEY (`walletId`) REFERENCES `publisher_wallets` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `stripe_accounts` (
  `id` VARCHAR(191) NOT NULL,
  `publisherId` VARCHAR(191) NOT NULL,
  `stripeAccountId` VARCHAR(191) NOT NULL,
  `country` CHAR(2) NULL,
  `defaultCurrency` CHAR(3) NULL,
  `onboardingCompleted` BOOLEAN NOT NULL DEFAULT false,
  `chargesEnabled` BOOLEAN NOT NULL DEFAULT false,
  `payoutsEnabled` BOOLEAN NOT NULL DEFAULT false,
  `detailsSubmitted` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `stripe_accounts_publisherId_key` (`publisherId`),
  UNIQUE INDEX `stripe_accounts_stripeAccountId_key` (`stripeAccountId`),
  CONSTRAINT `stripe_accounts_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `wallet_transactions` (
  `id` VARCHAR(191) NOT NULL,
  `walletId` VARCHAR(191) NOT NULL,
  `publisherId` VARCHAR(191) NOT NULL,
  `orderId` VARCHAR(191) NULL,
  `payoutRequestId` VARCHAR(191) NULL,
  `type` ENUM('ORDER_EARNING', 'PAYOUT_REQUEST', 'PAYOUT_COMPLETED', 'PAYOUT_FAILED', 'REFUND_DEDUCTION', 'ADMIN_ADJUSTMENT') NOT NULL,
  `status` ENUM('COMPLETED', 'PENDING', 'PROCESSING', 'FAILED', 'ON_HOLD') NOT NULL DEFAULT 'PENDING',
  `amount` DECIMAL(18, 3) NOT NULL,
  `currency` CHAR(3) NOT NULL,
  `description` VARCHAR(512) NOT NULL,
  `referenceId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `wallet_transactions_referenceId_key` (`referenceId`),
  INDEX `wallet_transactions_publisherId_createdAt_idx` (`publisherId`, `createdAt`),
  INDEX `wallet_transactions_walletId_createdAt_idx` (`walletId`, `createdAt`),
  INDEX `wallet_transactions_orderId_type_status_idx` (`orderId`, `type`, `status`),
  INDEX `wallet_transactions_payoutRequestId_type_idx` (`payoutRequestId`, `type`),
  CONSTRAINT `wallet_transactions_walletId_fkey` FOREIGN KEY (`walletId`) REFERENCES `publisher_wallets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_payoutRequestId_fkey` FOREIGN KEY (`payoutRequestId`) REFERENCES `payout_requests` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TEMPORARY TABLE `_publisher_wallet_earning_backfill` AS
SELECT
  o.`id` AS `orderId`,
  pp.`userId` AS `publisherId`,
  o.`paymentCurrency` AS `currency`,
  CAST(o.`paymentAmount` AS DECIMAL(18, 3)) / CASE
    WHEN o.`paymentCurrency` IN ('JPY', 'KRW') THEN 1
    WHEN o.`paymentCurrency` IN ('BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND') THEN 1000
    ELSE 100
  END AS `amount`,
  CASE
    WHEN o.`status` = 'COMPLETED' THEN 'COMPLETED'
    WHEN o.`status` = 'CANCELLED' THEN 'ON_HOLD'
    ELSE 'PENDING'
  END AS `earningStatus`
FROM `orders` o
INNER JOIN `publisher_websites` pw ON pw.`id` = o.`publisherWebsiteId`
INNER JOIN `publisher_profiles` pp ON pp.`id` = pw.`publisherProfileId`
WHERE o.`paymentStatus` = 'PAID'
  AND o.`paymentAmount` > 0
  AND o.`paymentCurrency` IS NOT NULL;

INSERT INTO `publisher_wallets` (
  `id`, `publisherId`, `currency`, `availableBalance`, `pendingBalance`, `onHoldBalance`,
  `totalEarned`, `totalWithdrawn`, `createdAt`, `updatedAt`
)
SELECT
  CONCAT('wallet-backfill-', LEFT(SHA2(CONCAT(`publisherId`, ':', `currency`), 256), 48)),
  `publisherId`,
  `currency`,
  SUM(CASE WHEN `earningStatus` = 'COMPLETED' THEN `amount` ELSE 0 END),
  SUM(CASE WHEN `earningStatus` = 'PENDING' THEN `amount` ELSE 0 END),
  SUM(CASE WHEN `earningStatus` = 'ON_HOLD' THEN `amount` ELSE 0 END),
  SUM(`amount`),
  0,
  CURRENT_TIMESTAMP(3),
  CURRENT_TIMESTAMP(3)
FROM `_publisher_wallet_earning_backfill`
GROUP BY `publisherId`, `currency`;

INSERT INTO `wallet_transactions` (
  `id`, `walletId`, `publisherId`, `orderId`, `type`, `status`, `amount`, `currency`,
  `description`, `referenceId`, `createdAt`, `updatedAt`
)
SELECT
  CONCAT('wallet-tx-backfill-', LEFT(SHA2(b.`orderId`, 256), 48)),
  w.`id`,
  b.`publisherId`,
  b.`orderId`,
  'ORDER_EARNING',
  b.`earningStatus`,
  b.`amount`,
  b.`currency`,
  CONCAT('Publisher earnings for order ', b.`orderId`),
  CONCAT('legacy-order-earning:', b.`orderId`),
  CURRENT_TIMESTAMP(3),
  CURRENT_TIMESTAMP(3)
FROM `_publisher_wallet_earning_backfill` b
INNER JOIN `publisher_wallets` w
  ON w.`publisherId` = b.`publisherId` AND w.`currency` = b.`currency`;

DROP TEMPORARY TABLE `_publisher_wallet_earning_backfill`;