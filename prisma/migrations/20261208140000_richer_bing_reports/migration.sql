ALTER TABLE `bing_webmaster_metrics`
    ADD COLUMN `crawlStats` JSON NULL,
    ADD COLUMN `crawlIssues` JSON NULL,
    ADD COLUMN `inboundLinks` JSON NULL;

UPDATE `bing_webmaster_metrics`
SET `crawlStats` = '[]',
    `crawlIssues` = '[]',
    `inboundLinks` = '[]';

ALTER TABLE `bing_webmaster_metrics`
    MODIFY COLUMN `crawlStats` JSON NOT NULL,
    MODIFY COLUMN `crawlIssues` JSON NOT NULL,
    MODIFY COLUMN `inboundLinks` JSON NOT NULL;
