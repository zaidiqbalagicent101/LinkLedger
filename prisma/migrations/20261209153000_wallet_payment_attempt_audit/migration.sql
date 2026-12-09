ALTER TABLE `wallet_transactions`
  ADD COLUMN `paymentAttemptId` VARCHAR(191) NULL,
  ADD INDEX `wallet_transactions_paymentAttemptId_type_idx` (`paymentAttemptId`, `type`),
  ADD CONSTRAINT `wallet_transactions_paymentAttemptId_fkey` FOREIGN KEY (`paymentAttemptId`) REFERENCES `payment_attempts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE `wallet_transactions` wt
SET wt.`paymentAttemptId` = (
  SELECT pa.`id`
  FROM `payment_attempts` pa
  WHERE pa.`orderId` = wt.`orderId`
    AND pa.`status` = 'PAID'
  ORDER BY pa.`updatedAt` DESC
  LIMIT 1
)
WHERE wt.`type` = 'ORDER_EARNING'
  AND wt.`referenceId` LIKE 'legacy-order-earning:%';