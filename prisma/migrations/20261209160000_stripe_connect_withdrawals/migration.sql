ALTER TABLE `payout_requests`
  ADD COLUMN `idempotencyKey` VARCHAR(191) NULL,
  ADD COLUMN `payoutAttemptCount` INTEGER NOT NULL DEFAULT 0;

UPDATE `payout_requests`
SET `idempotencyKey` = CONCAT('legacy-payout:', `id`)
WHERE `idempotencyKey` IS NULL;

ALTER TABLE `payout_requests`
  MODIFY `idempotencyKey` VARCHAR(191) NOT NULL,
  ADD UNIQUE INDEX `payout_requests_idempotencyKey_key` (`idempotencyKey`);

ALTER TABLE `stripe_accounts`
  ADD COLUMN `stripeTransfersEnabled` BOOLEAN NOT NULL DEFAULT false;