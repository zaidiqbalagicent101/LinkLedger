ALTER TABLE `google_search_console_metrics`
    ADD COLUMN `dailyTrend` JSON NULL,
    ADD COLUMN `topQueries` JSON NULL,
    ADD COLUMN `topPages` JSON NULL,
    ADD COLUMN `countries` JSON NULL,
    ADD COLUMN `devices` JSON NULL,
    ADD COLUMN `searchAppearances` JSON NULL;

UPDATE `google_search_console_metrics`
SET `dailyTrend` = '[]',
    `topQueries` = '[]',
    `topPages` = '[]',
    `countries` = '[]',
    `devices` = '[]',
    `searchAppearances` = '[]';

ALTER TABLE `google_search_console_metrics`
    MODIFY COLUMN `dailyTrend` JSON NOT NULL,
    MODIFY COLUMN `topQueries` JSON NOT NULL,
    MODIFY COLUMN `topPages` JSON NOT NULL,
    MODIFY COLUMN `countries` JSON NOT NULL,
    MODIFY COLUMN `devices` JSON NOT NULL,
    MODIFY COLUMN `searchAppearances` JSON NOT NULL;
