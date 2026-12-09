ALTER TABLE `stripe_accounts`
  ADD COLUMN `manualPayoutsEnabled` BOOLEAN NOT NULL DEFAULT false;