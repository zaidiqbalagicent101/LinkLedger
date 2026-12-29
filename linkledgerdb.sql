-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: linkledger
-- ------------------------------------------------------
-- Server version	8.0.46-0ubuntu0.22.04.6

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('01e6f7c2-61bb-4221-b516-0fa9bdd756ce','b376ded18e844c99376abd93e4030f8a9cbfb9dd0b3692093bd1b010f169292a','2026-12-28 07:23:18.259','20261120093822_order_cancellation_history',NULL,NULL,'2026-12-28 07:23:18.174',1),('19f02703-d8bd-4aa4-89bb-6426ae3edf5b','2e479cd91fb3189a7e0f71b162871be07e6dd321610600c7943ca0a59d9343f0','2026-12-28 07:23:20.762','20261218063154_add_gsc_account_consent',NULL,NULL,'2026-12-28 07:23:20.501',1),('1cd25e83-8a54-4824-93eb-354f8fbdb745','a592964b294f8513de2e43b1880c870371d812e0393b3ed6d31c6a03a3e5a13f','2026-12-28 07:23:16.869','20261119112511_publisher_admin_module',NULL,NULL,'2026-12-28 07:23:16.352',1),('211026db-b3d5-47e3-b83f-ec608b373874','3b5eb1055e31a0863f339920c24b33152947cbc09c7600d7a2eb44b6b6dfdb4f','2026-12-28 07:23:19.654','20261208130000_bing_webmaster',NULL,NULL,'2026-12-28 07:23:19.429',1),('279a29bd-0968-49fa-89d0-0bca8fc1395c','34c311e4d97bc187d4a9e2562a86a6e69a1ba6dae513e328e978e951e72a7ace','2026-12-28 07:23:18.683','20261125120000_advertiser_cart',NULL,NULL,'2026-12-28 07:23:18.639',1),('2bb13141-9f94-43b2-acfd-d15829122786','64c31ac69935d75d9f6d45197daeea67bbf4130472e61902b3b25db253acdaac','2026-12-28 07:23:18.269','20261123120000_order_fulfillment_events',NULL,NULL,'2026-12-28 07:23:18.263',1),('3f3e2235-b295-46bc-a94b-41359d72c992','05cbb367229cc71608e978c99410360527866bd3278264499356924305b9954d','2026-12-28 07:23:18.636','20261123130000_razorpay_payments',NULL,NULL,'2026-12-28 07:23:18.273',1),('47c73d47-302a-442b-9fdb-7f06740fe840','a4a07c86eab27d777467c38825709e398e3e16f849dcc5751a035faad1fb16ff','2026-12-28 07:23:19.307','20261207120000_google_search_console',NULL,NULL,'2026-12-28 07:23:19.064',1),('516449a3-9b58-47b7-87d4-722678cbc814','b29fee6c4ae33c06720cb1aec0b5b8356c457de0a0ab3089f98f559a6d932215','2026-12-28 07:23:20.891','20261222095535_password_reset_tokens',NULL,NULL,'2026-12-28 07:23:20.765',1),('63870d9c-aff5-4eef-b9de-caf4d5d50d79','1a8c7100fcdfc5a7c6011df142dcaab34e3a245065101e07fb63dfec683ae1ea','2026-12-28 07:23:18.950','20261126140000_stripe_payments',NULL,NULL,'2026-12-28 07:23:18.735',1),('65f7e391-1549-4ce5-a7ee-ee0605dec145','40ce585dc0388be3ded64b04be158876b4699421bb5e72edf638b18f6951d067','2026-12-28 10:34:21.410','20261228110000_order_messages',NULL,NULL,'2026-12-28 10:34:21.362',1),('6cf5d51a-f58d-4b9e-8ed4-13407e63d864','0af5d381010a3b56bb4b116414c572e60e9ea5d9ccc14296da90bc3269105b9b','2026-12-28 07:23:17.389','20261120065232_collaboration_requests',NULL,NULL,'2026-12-28 07:23:16.992',1),('79180006-5976-42ea-b6be-33e147ef14da','d5c3aaba188d358944e97008bf74a03cb9ee145e28e0f4a91bb9c5c2e0ed8fdb','2026-12-28 07:23:19.771','20261208140000_richer_bing_reports',NULL,NULL,'2026-12-28 07:23:19.658',1),('7aebaf0d-224a-4da6-a3ef-e14bbe564e73','bab37160cef4b343f937dae3ad35920758f89fb26e75346ab1fe0412144582a4','2026-12-28 07:23:19.061','20261126150000_stripe_refund_support',NULL,NULL,'2026-12-28 07:23:18.952',1),('7d28bc3d-d44a-4d63-ae65-001dbbf2e9cf','230b3fc1d737fbe7fc0895d03bd634a89b4d864a451df0d59ef529febdd34401','2026-12-28 07:23:18.732','20261126120000_order_fulfillment_history',NULL,NULL,'2026-12-28 07:23:18.687',1),('7e11f7e0-d9fd-449b-a759-8d696156d515','a4fe8871f95777306d802a8f0e90495fa37264af31f462e1456af1e2dca4716c','2026-12-28 07:23:16.989','20261120055929_publisher_services_pricing',NULL,NULL,'2026-12-28 07:23:16.872',1),('8dbdc440-8d08-443b-a895-997f3ce47c8d','f5ed158f374c78e901afa6385686c99efa266ef282201afeb4de9cd6fed02c9f','2026-12-28 07:23:18.170','20261120093658_direct_orders_custom_deals',NULL,NULL,'2026-12-28 07:23:17.392',1),('8ff5329c-6f51-4f4a-ba42-c3283f543edf','48d5ddf6a39312f17d1f0d963b81c22a8cd800b56b86776dffaedbce244c1109','2026-12-28 07:23:19.903','20261209120000_order_publication_url',NULL,NULL,'2026-12-28 07:23:19.775',1),('9424f191-e8e8-4586-a22a-686c46bdfa38','4e97a3b49db7a424d4c4113bb99d82132c0b15c8c71f9dbbf95a99f16197be26','2026-12-28 07:23:19.426','20261208120000_richer_google_search_console',NULL,NULL,'2026-12-28 07:23:19.311',1),('aca4bc6f-919a-4708-9a2c-16c3f3b68bed','cd7aaf40100cd28d0970a4d604347c6ca3d22c8278b1986d0f573526cf33c18c','2026-12-28 10:20:23.960','20261228090000_advertiser_shortlist',NULL,NULL,'2026-12-28 10:20:23.914',1),('cc7fd343-297e-4f78-b1d3-95a72bc834de','d98d84163dbc4a40e2825f6697e8d1b6a7da58075e530466c1eaee6b0d332b1f','2026-12-28 07:23:16.348','20261119104204_linkledger',NULL,NULL,'2026-12-28 07:23:16.213',1),('d570e753-6c3a-4eff-9333-1724c3a9ab88','9a6b5c0d1005a2b2e0178bc08c8e8c53a1e24c7c71d084cb0f0d8db38ab58827','2026-12-28 07:23:20.930','20261222101219_email_verifications',NULL,NULL,'2026-12-28 07:23:20.894',1),('d8c6dd15-f968-4078-9fef-e702427df1fd','ddc3aecd9f09fdbff20cbe9fd01f9233323c655b7645d4e1b5799a20fe72638e','2026-12-28 07:23:20.211','20261209153000_wallet_payment_attempt_audit',NULL,NULL,'2026-12-28 07:23:20.094',1),('de5fa96c-6fb9-4ef6-a2ad-de01d7c5a8a2','1aeecb55b29700b48201468560f2c771ebb60ee4497b44fe56b48b0bb59b17e5','2026-12-28 07:23:20.497','20261209163000_stripe_manual_payout_schedule',NULL,NULL,'2026-12-28 07:23:20.438',1),('e65edb39-44fd-41d7-97a6-fbc29fdc3c95','00fdfe97093a14918a9667f97adb3098a4bb2954fe4fd12a3957e91fb668c54f','2026-12-28 07:23:20.090','20261209150000_publisher_wallet_phase1',NULL,NULL,'2026-12-28 07:23:19.907',1),('f0bf2601-f28f-4046-9ee9-92b6f7f550aa','3fcdf8e4ebf952a56d7103f6d578237d3f24442d1bfdc5316e92507aa4a20204','2026-12-29 07:59:11.967','20261229075911_publisher_notification_preferences',NULL,NULL,'2026-12-29 07:59:11.757',1),('f7bc467b-0ede-4c4e-aef9-4ade29876d68','699f9f1088b0276fef3dcd992d7d12af895097405c54b9ef00b058c069737cd3','2026-12-28 07:23:20.434','20261209160000_stripe_connect_withdrawals',NULL,NULL,'2026-12-28 07:23:20.215',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `advertiser_cart_items`
--

DROP TABLE IF EXISTS `advertiser_cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `advertiser_cart_items` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `advertiserId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherServiceId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `advertiser_cart_items_advertiserId_publisherServiceId_key` (`advertiserId`,`publisherServiceId`),
  KEY `advertiser_cart_items_advertiserId_createdAt_idx` (`advertiserId`,`createdAt`),
  KEY `advertiser_cart_items_publisherServiceId_fkey` (`publisherServiceId`),
  CONSTRAINT `advertiser_cart_items_advertiserId_fkey` FOREIGN KEY (`advertiserId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `advertiser_cart_items_publisherServiceId_fkey` FOREIGN KEY (`publisherServiceId`) REFERENCES `publisher_services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `advertiser_cart_items`
--

LOCK TABLES `advertiser_cart_items` WRITE;
/*!40000 ALTER TABLE `advertiser_cart_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `advertiser_cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `advertiser_shortlist_items`
--

DROP TABLE IF EXISTS `advertiser_shortlist_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `advertiser_shortlist_items` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `advertiserId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherServiceId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `advertiser_shortlist_items_advertiserId_publisherServiceId_key` (`advertiserId`,`publisherServiceId`),
  KEY `advertiser_shortlist_items_advertiserId_createdAt_idx` (`advertiserId`,`createdAt`),
  KEY `advertiser_shortlist_items_publisherServiceId_fkey` (`publisherServiceId`),
  CONSTRAINT `advertiser_shortlist_items_advertiserId_fkey` FOREIGN KEY (`advertiserId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `advertiser_shortlist_items_publisherServiceId_fkey` FOREIGN KEY (`publisherServiceId`) REFERENCES `publisher_services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `advertiser_shortlist_items`
--

LOCK TABLES `advertiser_shortlist_items` WRITE;
/*!40000 ALTER TABLE `advertiser_shortlist_items` DISABLE KEYS */;
INSERT INTO `advertiser_shortlist_items` VALUES ('cmy74xgef0003q1gp4lz77b0y','cmy6ych6p0000migp7cu67gnl','cmy6yjnlb000r96gpaimw0r3w','2026-12-28 10:29:12.136'),('cmy74xgeg0004q1gpbj38gcxo','cmy6ych6p0000migp7cu67gnl','cmy71raut0002bagpqrxwvoiw','2026-12-28 10:29:12.136'),('cmy74xgeg0005q1gpbsvsyhts','cmy6ych6p0000migp7cu67gnl','cmy729ets0008bagplfk7iw8w','2026-12-28 10:29:12.136');
/*!40000 ALTER TABLE `advertiser_shortlist_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bing_webmaster_integrations`
--

DROP TABLE IF EXISTS `bing_webmaster_integrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bing_webmaster_integrations` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherProfileId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `encryptedApiKey` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `connectedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `lastSyncedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `bing_webmaster_integrations_publisherProfileId_key` (`publisherProfileId`),
  CONSTRAINT `bing_webmaster_integrations_publisherProfileId_fkey` FOREIGN KEY (`publisherProfileId`) REFERENCES `publisher_profiles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bing_webmaster_integrations`
--

LOCK TABLES `bing_webmaster_integrations` WRITE;
/*!40000 ALTER TABLE `bing_webmaster_integrations` DISABLE KEYS */;
/*!40000 ALTER TABLE `bing_webmaster_integrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bing_webmaster_metrics`
--

DROP TABLE IF EXISTS `bing_webmaster_metrics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bing_webmaster_metrics` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherWebsiteId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `propertyUrl` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `clicks` int NOT NULL DEFAULT '0',
  `impressions` int NOT NULL DEFAULT '0',
  `clickThroughRate` double NOT NULL,
  `averagePosition` double NOT NULL,
  `dailyTrend` json NOT NULL,
  `topQueries` json NOT NULL,
  `topPages` json NOT NULL,
  `lastSyncedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `crawlStats` json NOT NULL,
  `crawlIssues` json NOT NULL,
  `inboundLinks` json NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `bing_webmaster_metrics_publisherWebsiteId_key` (`publisherWebsiteId`),
  KEY `bing_webmaster_metrics_lastSyncedAt_idx` (`lastSyncedAt`),
  CONSTRAINT `bing_webmaster_metrics_publisherWebsiteId_fkey` FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bing_webmaster_metrics`
--

LOCK TABLES `bing_webmaster_metrics` WRITE;
/*!40000 ALTER TABLE `bing_webmaster_metrics` DISABLE KEYS */;
/*!40000 ALTER TABLE `bing_webmaster_metrics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `collaboration_requests`
--

DROP TABLE IF EXISTS `collaboration_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `collaboration_requests` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `advertiserId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherWebsiteId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `publisherServiceId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `websiteNameSnapshot` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteUrlSnapshot` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `serviceNameSnapshot` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `serviceTypeSnapshot` enum('GUEST_POST','SPONSORED_ARTICLE','LINK_INSERTION','BANNER_ADVERTISEMENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `originalPrice` decimal(10,2) NOT NULL,
  `originalCurrency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `topic` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `targetUrl` varchar(2048) COLLATE utf8mb4_unicode_ci NOT NULL,
  `anchorText` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `proposedBudget` decimal(10,2) NOT NULL,
  `proposedCurrency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contentRequirements` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `additionalInstructions` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','ACCEPTED','REJECTED','NEGOTIATION','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `publisherResponse` text COLLATE utf8mb4_unicode_ci,
  `revisedPrice` decimal(10,2) DEFAULT NULL,
  `revisedCurrency` char(3) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `revisedTerms` text COLLATE utf8mb4_unicode_ci,
  `revisedAt` datetime(3) DEFAULT NULL,
  `acceptedAt` datetime(3) DEFAULT NULL,
  `cancelledAt` datetime(3) DEFAULT NULL,
  `completedAt` datetime(3) DEFAULT NULL,
  `dealId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `collaboration_requests_dealId_key` (`dealId`),
  KEY `collaboration_requests_advertiserId_createdAt_idx` (`advertiserId`,`createdAt`),
  KEY `collaboration_requests_publisherWebsiteId_status_createdAt_idx` (`publisherWebsiteId`,`status`,`createdAt`),
  KEY `collaboration_requests_publisherServiceId_status_idx` (`publisherServiceId`,`status`),
  KEY `collaboration_requests_status_createdAt_idx` (`status`,`createdAt`),
  CONSTRAINT `collaboration_requests_advertiserId_fkey` FOREIGN KEY (`advertiserId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `collaboration_requests_publisherServiceId_fkey` FOREIGN KEY (`publisherServiceId`) REFERENCES `publisher_services` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `collaboration_requests_publisherWebsiteId_fkey` FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `collaboration_requests`
--

LOCK TABLES `collaboration_requests` WRITE;
/*!40000 ALTER TABLE `collaboration_requests` DISABLE KEYS */;
INSERT INTO `collaboration_requests` VALUES ('cmy6yl1x1000t96gpubouvqiw','cmy6ych6p0000migp7cu67gnl','cmy6yhcbg000m96gpxqr157de','cmy6yjnlb000r96gpaimw0r3w','alphaedge.net.in','https://alphaedge.net.in','Guest post','GUEST_POST',120.00,'USD','gust post','http://localhost:3000/advertiser/marketplace/cmy6yhcbg000m96gpxqr157de/offer/cmy6yjnlb000r96gpaimw0r3w','txt',120.00,'USD','thsi si cover','Requested delivery: 5 days\n\nOffer rationale: 90','ACCEPTED',NULL,110.00,'USD','Delivery: 5 days','2026-12-28 07:32:16.740','2026-12-28 07:32:26.324',NULL,NULL,NULL,'2026-12-28 07:31:35.798','2026-12-28 07:32:26.325'),('cmy77wbiy0008wegpyxrbz6p6','cmy6ych6p0000migp7cu67gnl','cmy77t2pl0004wegpmokhs9sb','cmy77tkvo0005wegp35q81ond','web name','https://localhost:3000','Guest post','GUEST_POST',345.00,'USD','article topci','http://localhost:3000/advertiser/marketplace/cmy77t2pl0004wegpmokhs9sb/offer/cmy77tkvo0005wegp35q81ond','text',300.00,'USD','http://localhost:3000/advertiser/marketplace/cmy77t2pl0004wegpmokhs9sb/offer/cmy77tkvo0005wegp35q81ondhttp://localhost:3000/advertiser/marketplace/cmy77t2pl0004wegpmokhs9sb/offer/cmy77tkvo0005wegp35q81ond','Requested delivery: 9 days\n\nOffer rationale: its good','PENDING',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-28 11:52:18.010','2026-12-28 11:52:18.010'),('cmy7847ua0009wegptg65ome4','cmy6ych6p0000migp7cu67gnl','cmy77t2pl0004wegpmokhs9sb','cmy77tkvo0005wegp35q81ond','web name','https://localhost:3000','Guest post','GUEST_POST',345.00,'USD','Article publish','https://www.alphaedge.net.in/','admission enquiry',280.00,'USD','this will over admission form','Requested delivery: 9 days\n\nOffer rationale: its max we can offer','PENDING',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-28 11:58:26.482','2026-12-28 11:58:26.482'),('cmy78durv000cwegpn3jp6hr7','cmy6ych6p0000migp7cu67gnl','cmy6yhcbg000m96gpxqr157de','cmy78cqnn000bwegp4taoqpsm','alphaedge.net.in','https://alphaedge.net.in','Link insertion(by rubikon)','LINK_INSERTION',50.00,'USD','Link insertion(by rubikon)','http://localhost:3000/advertiser/marketplace/cmy6yhcbg000m96gpxqr157de/offer/cmy78cqnn000bwegp4taoqpsm','Link insertion(by rubikon)',40.00,'USD','Link insertion(by rubikon)','Requested delivery: 5 days','PENDING',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-28 12:05:56.107','2026-12-28 12:05:56.107');
/*!40000 ALTER TABLE `collaboration_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `email_verifications`
--

DROP TABLE IF EXISTS `email_verifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `email_verifications` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fullName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('ADVERTISER','ADMIN','PUBLISHER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `codeHash` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email_verifications_email_key` (`email`),
  KEY `email_verifications_expiresAt_idx` (`expiresAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_verifications`
--

LOCK TABLES `email_verifications` WRITE;
/*!40000 ALTER TABLE `email_verifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `email_verifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `google_search_console_integrations`
--

DROP TABLE IF EXISTS `google_search_console_integrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `google_search_console_integrations` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherProfileId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `encryptedRefreshToken` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `connectedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `lastSyncedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `discoveredProperties` json NOT NULL,
  `googleAccountEmail` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `googleAccountName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `google_search_console_integrations_publisherProfileId_key` (`publisherProfileId`),
  CONSTRAINT `google_search_console_integrations_publisherProfileId_fkey` FOREIGN KEY (`publisherProfileId`) REFERENCES `publisher_profiles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `google_search_console_integrations`
--

LOCK TABLES `google_search_console_integrations` WRITE;
/*!40000 ALTER TABLE `google_search_console_integrations` DISABLE KEYS */;
INSERT INTO `google_search_console_integrations` VALUES ('cmy6yh8gz000l96gp3qn55kxv','cmy6ygtm7000k96gpdrl8v5pq','2dJ4ToZfFPHXW7n9.ebr-NT5hTG3jt7b_EKup7g.SwSEOhkzkYI72xwagDsIG6-_ZKJeBnXnup2F-ciJm7wOrUH3PD0DmI7UAdyal5VLsSX35WPw_zwYEHVtPfkCrYga6yqFr8PdwcA7x1RNywJO_zfjaUt7n9TOOEChI0yWi_4bxzh2-pOUQROxKElW_sZpb1-Fk8vZvCNhiJGmxQ','2026-12-28 07:28:37.665','2026-12-28 07:28:43.265','2026-12-28 07:28:37.667','2026-12-28 07:28:43.966','[{\"siteUrl\": \"https://www.alphaedge.net.in/\", \"permissionLevel\": \"siteOwner\"}]','gitcopilotid@gmail.com','Copilot');
/*!40000 ALTER TABLE `google_search_console_integrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `google_search_console_metrics`
--

DROP TABLE IF EXISTS `google_search_console_metrics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `google_search_console_metrics` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherWebsiteId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `propertyUrl` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `clicks` int NOT NULL DEFAULT '0',
  `impressions` int NOT NULL DEFAULT '0',
  `clickThroughRate` double NOT NULL,
  `averagePosition` double NOT NULL,
  `lastSyncedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `dailyTrend` json NOT NULL,
  `topQueries` json NOT NULL,
  `topPages` json NOT NULL,
  `countries` json NOT NULL,
  `devices` json NOT NULL,
  `searchAppearances` json NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `google_search_console_metrics_publisherWebsiteId_key` (`publisherWebsiteId`),
  KEY `google_search_console_metrics_lastSyncedAt_idx` (`lastSyncedAt`),
  CONSTRAINT `google_search_console_metrics_publisherWebsiteId_fkey` FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `google_search_console_metrics`
--

LOCK TABLES `google_search_console_metrics` WRITE;
/*!40000 ALTER TABLE `google_search_console_metrics` DISABLE KEYS */;
INSERT INTO `google_search_console_metrics` VALUES ('cmy6yhdbt000n96gpyn2erb9l','cmy6yhcbg000m96gpxqr157de','https://www.alphaedge.net.in/',0,0,0,0,'2026-12-28 07:28:43.961','[{\"date\": \"2026-12-02\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-03\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-04\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-05\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-06\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-07\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-08\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-09\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-10\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-11\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-12\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-13\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-14\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-15\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-16\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-17\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-18\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-19\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-20\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-21\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-22\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-23\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-24\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-25\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}, {\"date\": \"2026-12-26\", \"clicks\": 0, \"position\": 0, \"impressions\": 0, \"clickThroughRate\": 0}]','[]','[]','[]','[]','[]');
/*!40000 ALTER TABLE `google_search_console_metrics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification_preferences`
--

DROP TABLE IF EXISTS `notification_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_preferences` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `liveLinkEmail` tinyint(1) NOT NULL DEFAULT '1',
  `liveLinkApp` tinyint(1) NOT NULL DEFAULT '1',
  `offerReplyEmail` tinyint(1) NOT NULL DEFAULT '1',
  `offerReplyApp` tinyint(1) NOT NULL DEFAULT '1',
  `dueOrderEmail` tinyint(1) NOT NULL DEFAULT '1',
  `dueOrderApp` tinyint(1) NOT NULL DEFAULT '1',
  `messageEmail` tinyint(1) NOT NULL DEFAULT '0',
  `messageApp` tinyint(1) NOT NULL DEFAULT '1',
  `paymentEmail` tinyint(1) NOT NULL DEFAULT '1',
  `paymentApp` tinyint(1) NOT NULL DEFAULT '1',
  `newWebsiteEmail` tinyint(1) NOT NULL DEFAULT '0',
  `newWebsiteApp` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `notification_preferences_userId_key` (`userId`),
  CONSTRAINT `notification_preferences_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_preferences`
--

LOCK TABLES `notification_preferences` WRITE;
/*!40000 ALTER TABLE `notification_preferences` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `href` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `readAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `notifications_userId_readAt_createdAt_idx` (`userId`,`readAt`,`createdAt`),
  CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_fulfillment_events`
--

DROP TABLE IF EXISTS `order_fulfillment_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_fulfillment_events` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `orderId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actorId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('STARTED','CONTENT_SUBMITTED','REVISION_REQUESTED','CONTENT_APPROVED','FINAL_URL_SUBMITTED','FINAL_URL_APPROVED','COMPLETED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `contentUrl` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contentText` longtext COLLATE utf8mb4_unicode_ci,
  `feedback` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `order_fulfillment_events_orderId_createdAt_idx` (`orderId`,`createdAt`),
  KEY `order_fulfillment_events_actorId_createdAt_idx` (`actorId`,`createdAt`),
  CONSTRAINT `order_fulfillment_events_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `order_fulfillment_events_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_fulfillment_events`
--

LOCK TABLES `order_fulfillment_events` WRITE;
/*!40000 ALTER TABLE `order_fulfillment_events` DISABLE KEYS */;
INSERT INTO `order_fulfillment_events` VALUES ('cmy72hw8l000dbagpwmo845o5','cmy72ae3u000abagpo7vy4hqq','cmy6yg82s000i96gppdartyqc','STARTED',NULL,NULL,NULL,'2026-12-28 09:21:06.933'),('cmy72i1aq000ebagpygzvjvd5','cmy72ae3u000abagpo7vy4hqq','cmy6yg82s000i96gppdartyqc','CONTENT_SUBMITTED','http://localhost:3000/publisher/orders/cmy72ae3u000abagpo7vy4hqq',NULL,'ok','2026-12-28 09:21:13.490'),('cmy72ia35000fbagpdold9o9b','cmy72ae3u000abagpo7vy4hqq','cmy6ych6p0000migp7cu67gnl','CONTENT_APPROVED',NULL,NULL,NULL,'2026-12-28 09:21:24.881'),('cmy72mvkc000gbagp8gjo438k','cmy72ae3u000abagpo7vy4hqq','cmy6yg82s000i96gppdartyqc','FINAL_URL_SUBMITTED','http://localhost:3000/live',NULL,NULL,'2026-12-28 09:24:59.340'),('cmy72uwrc000hbagp0av6co7p','cmy72ae3u000abagpo7vy4hqq','cmy6ych6p0000migp7cu67gnl','FINAL_URL_APPROVED',NULL,NULL,NULL,'2026-12-28 09:31:14.136'),('cmy72uwri000ibagp309nobis','cmy72ae3u000abagpo7vy4hqq','cmy6ych6p0000migp7cu67gnl','COMPLETED',NULL,NULL,NULL,'2026-12-28 09:31:14.142'),('cmy8bsjv60002l0gpgqt4b5z0','cmy725r1h0005bagp6ppq7z0c','cmy6yg82s000i96gppdartyqc','STARTED',NULL,NULL,NULL,'2026-12-29 06:29:06.834');
/*!40000 ALTER TABLE `order_fulfillment_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_messages`
--

DROP TABLE IF EXISTS `order_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_messages` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `orderId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `senderId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `order_messages_orderId_createdAt_idx` (`orderId`,`createdAt`),
  KEY `order_messages_senderId_createdAt_idx` (`senderId`,`createdAt`),
  CONSTRAINT `order_messages_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `order_messages_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_messages`
--

LOCK TABLES `order_messages` WRITE;
/*!40000 ALTER TABLE `order_messages` DISABLE KEYS */;
INSERT INTO `order_messages` VALUES ('cmy75c2nm0000wegpn237zx06','cmy72ae3u000abagpo7vy4hqq','cmy6ych6p0000migp7cu67gnl','ok','2026-12-28 10:40:34.163'),('cmy75crv30001wegponz99g7a','cmy72ae3u000abagpo7vy4hqq','cmy6ych6p0000migp7cu67gnl','hey this is from adv','2026-12-28 10:41:06.831'),('cmy75cyb90002wegp7kajupat','cmy72ae3u000abagpo7vy4hqq','cmy6yg82s000i96gppdartyqc','got it','2026-12-28 10:41:15.189');
/*!40000 ALTER TABLE `order_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `idempotencyKey` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source` enum('DIRECT_PURCHASE','CUSTOM_DEAL') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('CONFIRMED','IN_PROGRESS','CONTENT_SUBMITTED','REVISION_REQUESTED','APPROVED','PUBLISHED','COMPLETED','CANCELLATION_REQUESTED','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CONFIRMED',
  `paymentStatus` enum('PENDING','AUTHORIZED','PAID','FAILED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `advertiserId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherWebsiteId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `publisherServiceId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customRequestId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `websiteNameSnapshot` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteUrlSnapshot` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteNicheSnapshot` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `monthlyTrafficSnapshot` int NOT NULL,
  `websiteLanguageSnapshot` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `targetAudienceCountrySnapshot` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteDescriptionSnapshot` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `domainRatingSnapshot` int DEFAULT NULL,
  `domainAuthoritySnapshot` int DEFAULT NULL,
  `serviceNameSnapshot` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `serviceTypeSnapshot` enum('GUEST_POST','SPONSORED_ARTICLE','LINK_INSERTION','BANNER_ADVERTISEMENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `serviceDescriptionSnapshot` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `publishingGuidelinesSnapshot` text COLLATE utf8mb4_unicode_ci,
  `additionalConditionsSnapshot` text COLLATE utf8mb4_unicode_ci,
  `originalPrice` decimal(10,2) NOT NULL,
  `originalCurrency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `originalDeliveryTimeDays` int NOT NULL,
  `originalContentWritingIncluded` tinyint(1) NOT NULL,
  `originalLinkType` enum('DOFOLLOW','NOFOLLOW','BOTH','NOT_APPLICABLE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `originalMaximumLinks` int DEFAULT NULL,
  `originalHomepageLinkAvailable` tinyint(1) NOT NULL,
  `agreedPrice` decimal(10,2) NOT NULL,
  `agreedCurrency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `agreedDeliveryTimeDays` int NOT NULL,
  `agreedContentWritingIncluded` tinyint(1) NOT NULL,
  `agreedLinkType` enum('DOFOLLOW','NOFOLLOW','BOTH','NOT_APPLICABLE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `agreedNumberOfLinks` int DEFAULT NULL,
  `agreedHomepageLinkAvailable` tinyint(1) NOT NULL,
  `topic` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `targetUrl` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `anchorText` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contentRequirements` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `additionalInstructions` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `cancellationReason` text COLLATE utf8mb4_unicode_ci,
  `cancellationRequestedAt` datetime(3) DEFAULT NULL,
  `cancelledAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `cancellationRespondedAt` datetime(3) DEFAULT NULL,
  `cancellationResponse` text COLLATE utf8mb4_unicode_ci,
  `completedAt` datetime(3) DEFAULT NULL,
  `publishedAt` datetime(3) DEFAULT NULL,
  `razorpayOrderId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `razorpayPaymentId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `razorpayRefundId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paymentAmount` int DEFAULT NULL,
  `paymentCurrency` char(3) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paymentCapturedAt` datetime(3) DEFAULT NULL,
  `paymentRefundedAt` datetime(3) DEFAULT NULL,
  `paymentFailureCode` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paymentFailureMessage` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paymentUpdatedAt` datetime(3) DEFAULT NULL,
  `directPurchaseKey` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stripeRefundId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `publicationUrl` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `orders_idempotencyKey_key` (`idempotencyKey`),
  UNIQUE KEY `orders_customRequestId_key` (`customRequestId`),
  UNIQUE KEY `orders_razorpayOrderId_key` (`razorpayOrderId`),
  UNIQUE KEY `orders_razorpayPaymentId_key` (`razorpayPaymentId`),
  UNIQUE KEY `orders_razorpayRefundId_key` (`razorpayRefundId`),
  UNIQUE KEY `orders_directPurchaseKey_key` (`directPurchaseKey`),
  UNIQUE KEY `orders_stripeRefundId_key` (`stripeRefundId`),
  KEY `orders_advertiserId_createdAt_idx` (`advertiserId`,`createdAt`),
  KEY `orders_publisherWebsiteId_status_createdAt_idx` (`publisherWebsiteId`,`status`,`createdAt`),
  KEY `orders_publisherServiceId_status_idx` (`publisherServiceId`,`status`),
  KEY `orders_status_createdAt_idx` (`status`,`createdAt`),
  KEY `orders_paymentStatus_createdAt_idx` (`paymentStatus`,`createdAt`),
  KEY `orders_razorpayPaymentId_idx` (`razorpayPaymentId`),
  CONSTRAINT `orders_advertiserId_fkey` FOREIGN KEY (`advertiserId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `orders_customRequestId_fkey` FOREIGN KEY (`customRequestId`) REFERENCES `collaboration_requests` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `orders_publisherServiceId_fkey` FOREIGN KEY (`publisherServiceId`) REFERENCES `publisher_services` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `orders_publisherWebsiteId_fkey` FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES ('cmy6ym4wp000u96gp38fqwf7q','custom-deal-cmy6yl1x1000t96gpubouvqiw','CUSTOM_DEAL','CONFIRMED','PENDING','cmy6ych6p0000migp7cu67gnl','cmy6yhcbg000m96gpxqr157de','cmy6yjnlb000r96gpaimw0r3w','cmy6yl1x1000t96gpubouvqiw','alphaedge.net.in','https://alphaedge.net.in','General',0,'English','India','Verified website imported from Google Search Console: alphaedge.net.in.',NULL,NULL,'Guest post','GUEST_POST','DSFDCDSFDCDSFDCDSFDC','Publishing guidelinesPublishing guidelinesPublishing guidelines',NULL,120.00,'USD',5,0,'DOFOLLOW',1,0,110.00,'USD',5,0,'DOFOLLOW',1,0,'gust post','http://localhost:3000/advertiser/marketplace/cmy6yhcbg000m96gpxqr157de/offer/cmy6yjnlb000r96gpaimw0r3w','txt','thsi si cover','Requested delivery: 5 days\n\nOffer rationale: 90',NULL,NULL,NULL,'2026-12-28 07:32:26.329','2026-12-28 07:32:26.329',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),('cmy6yqizr000w96gpwuifox1h','78230a9f-be76-466a-acd8-53cdfde8952e','DIRECT_PURCHASE','CONFIRMED','PAID','cmy6ych6p0000migp7cu67gnl','cmy6yhcbg000m96gpxqr157de','cmy6yjnlb000r96gpaimw0r3w',NULL,'alphaedge.net.in','https://alphaedge.net.in','General',0,'English','India','Verified website imported from Google Search Console: alphaedge.net.in.',NULL,NULL,'Guest post','GUEST_POST','DSFDCDSFDCDSFDCDSFDC','Publishing guidelinesPublishing guidelinesPublishing guidelines',NULL,120.00,'USD',5,0,'DOFOLLOW',1,0,120.00,'USD',5,0,'DOFOLLOW',1,0,'topic','http://localhost:3000/advertiser/cart/cmy6yjnlb000r96gpaimw0r3w','tetx','efgsoisnvosivnsoivn','',NULL,NULL,NULL,'2026-12-28 07:35:51.207','2026-12-28 07:36:34.911',NULL,NULL,NULL,NULL,NULL,NULL,NULL,12000,'USD','2026-12-28 07:36:34.902',NULL,NULL,NULL,'2026-12-28 07:36:34.902','cmy6ych6p0000migp7cu67gnl:cmy6yjnlb000r96gpaimw0r3w',NULL,NULL),('cmy725r1h0005bagp6ppq7z0c','16bdb17b-2520-4a49-a2c3-88c31a784cd5','DIRECT_PURCHASE','IN_PROGRESS','PAID','cmy6ych6p0000migp7cu67gnl','cmy6yhcbg000m96gpxqr157de','cmy71raut0002bagpqrxwvoiw',NULL,'alphaedge.net.in','https://alphaedge.net.in','General',0,'English','India','Verified website imported from Google Search Console: alphaedge.net.in.',NULL,NULL,'Sponsored article','SPONSORED_ARTICLE','thisis sponsored','Publishing guidelines\r\nPublishing guidelines',NULL,90.00,'USD',5,0,'DOFOLLOW',1,0,90.00,'USD',5,0,'DOFOLLOW',1,0,'Three autumn loops near Bend','https://northpeak.example/day-packs','https://northpeak.example/day-packs','Three loops of 8 to 14 km with parking notes and elevation. Mention the Ridge 24 day pack where it fits.','Please do not compare us with other brands by name.',NULL,NULL,NULL,'2026-12-28 09:11:40.325','2026-12-29 06:29:06.831',NULL,NULL,NULL,NULL,NULL,NULL,NULL,9000,'USD','2026-12-28 09:12:16.899',NULL,NULL,NULL,'2026-12-28 09:12:16.899','cmy6ych6p0000migp7cu67gnl:cmy71raut0002bagpqrxwvoiw',NULL,NULL),('cmy72ae3u000abagpo7vy4hqq','248c68dd-b230-4d21-b9e9-53cda3fc7fdb','DIRECT_PURCHASE','COMPLETED','PAID','cmy6ych6p0000migp7cu67gnl','cmy6yhcbg000m96gpxqr157de','cmy729ets0008bagplfk7iw8w',NULL,'alphaedge.net.in','https://alphaedge.net.in','General',0,'English','India','Verified website imported from Google Search Console: alphaedge.net.in.',NULL,NULL,'Banner advertisement','BANNER_ADVERTISEMENT','banner ka adv gets','publishing guildelines','extra conditiona',5.00,'USD',5,0,'NOT_APPLICABLE',NULL,0,5.00,'USD',5,0,'NOT_APPLICABLE',NULL,0,'art topic','http://localhost:3000/advertiser/cart/cmy729ets0008bagplfk7iw8w','http://localhost:3000/advertiser/cart/cmy729ets0008bagplfk7iw8w','article ka coveer hai','avoid optiosn hai',NULL,NULL,NULL,'2026-12-28 09:15:16.842','2026-12-28 09:31:14.129',NULL,NULL,'2026-12-28 09:31:14.123','2026-12-28 09:24:59.333',NULL,NULL,NULL,500,'USD','2026-12-28 09:15:48.036',NULL,NULL,NULL,'2026-12-28 09:15:48.036','cmy6ych6p0000migp7cu67gnl:cmy729ets0008bagplfk7iw8w',NULL,'http://localhost:3000/live');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokenHash` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `usedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `password_reset_tokens_tokenHash_key` (`tokenHash`),
  KEY `password_reset_tokens_userId_idx` (`userId`),
  KEY `password_reset_tokens_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `password_reset_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_attempts`
--

DROP TABLE IF EXISTS `payment_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_attempts` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `orderId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `idempotencyKey` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `razorpayOrderId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `razorpayPaymentId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amount` int NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','AUTHORIZED','PAID','FAILED','REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `failureCode` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `failureMessage` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `lastVerifiedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `provider` enum('RAZORPAY','STRIPE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'RAZORPAY',
  `stripeCheckoutSessionId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stripePaymentIntentId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payment_attempts_idempotencyKey_key` (`idempotencyKey`),
  UNIQUE KEY `payment_attempts_razorpayOrderId_key` (`razorpayOrderId`),
  UNIQUE KEY `payment_attempts_razorpayPaymentId_key` (`razorpayPaymentId`),
  UNIQUE KEY `payment_attempts_stripeCheckoutSessionId_key` (`stripeCheckoutSessionId`),
  UNIQUE KEY `payment_attempts_stripePaymentIntentId_key` (`stripePaymentIntentId`),
  KEY `payment_attempts_orderId_createdAt_idx` (`orderId`,`createdAt`),
  KEY `payment_attempts_status_createdAt_idx` (`status`,`createdAt`),
  CONSTRAINT `payment_attempts_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_attempts`
--

LOCK TABLES `payment_attempts` WRITE;
/*!40000 ALTER TABLE `payment_attempts` DISABLE KEYS */;
INSERT INTO `payment_attempts` VALUES ('cmy6yqizt000x96gpu9fsfi3r','cmy6yqizr000w96gpwuifox1h','78230a9f-be76-466a-acd8-53cdfde8952e',NULL,NULL,12000,'USD','PAID',NULL,NULL,'2026-12-28 07:36:34.902','2026-12-28 07:35:51.207','2026-12-28 07:36:34.923','STRIPE','cs_test_a0ldUFkvT1XqUHLoSGMNzXT9pB9XIynlFcwr4zlvNehY9CaEVrywmDc1jE','pi_3UrYTgEgyhXqbmSN0VoZFbSa'),('cmy725r1j0006bagpy5dq4pa5','cmy725r1h0005bagp6ppq7z0c','16bdb17b-2520-4a49-a2c3-88c31a784cd5',NULL,NULL,9000,'USD','PAID',NULL,NULL,'2026-12-28 09:12:16.899','2026-12-28 09:11:40.325','2026-12-28 09:12:16.931','STRIPE','cs_test_a0ab6Z8oNEP5a4BcavgnK0EyCWtdN7XSodu0cbYKb0cYoQhJ4BSghVlLUL','pi_3UrZyJEgyhXqbmSN0qv1D0WB'),('cmy72ae3x000bbagpfln9k7fy','cmy72ae3u000abagpo7vy4hqq','248c68dd-b230-4d21-b9e9-53cda3fc7fdb',NULL,NULL,500,'USD','PAID',NULL,NULL,'2026-12-28 09:15:48.036','2026-12-28 09:15:16.842','2026-12-28 09:15:48.060','STRIPE','cs_test_a0cSOmreyCbk3Ap8vxgMBDHhXeOeyirJZkj2kE2CXXskLyYJrcFlSDWjGQ','pi_3Ura1jEgyhXqbmSN0YhJE2yk');
/*!40000 ALTER TABLE `payment_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payout_requests`
--

DROP TABLE IF EXISTS `payout_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payout_requests` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `walletId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(18,3) NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','PROCESSING','COMPLETED','FAILED','ON_HOLD','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `stripeTransferId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `stripePayoutId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `failureReason` text COLLATE utf8mb4_unicode_ci,
  `requestedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `processedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `idempotencyKey` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payoutAttemptCount` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `payout_requests_idempotencyKey_key` (`idempotencyKey`),
  UNIQUE KEY `payout_requests_stripeTransferId_key` (`stripeTransferId`),
  UNIQUE KEY `payout_requests_stripePayoutId_key` (`stripePayoutId`),
  KEY `payout_requests_publisherId_createdAt_idx` (`publisherId`,`createdAt`),
  KEY `payout_requests_walletId_status_createdAt_idx` (`walletId`,`status`,`createdAt`),
  KEY `payout_requests_status_createdAt_idx` (`status`,`createdAt`),
  CONSTRAINT `payout_requests_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `payout_requests_walletId_fkey` FOREIGN KEY (`walletId`) REFERENCES `publisher_wallets` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payout_requests`
--

LOCK TABLES `payout_requests` WRITE;
/*!40000 ALTER TABLE `payout_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `payout_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_profiles`
--

DROP TABLE IF EXISTS `publisher_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `publisher_profiles` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `businessName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contactNumber` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `profileImage` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `publisher_profiles_userId_key` (`userId`),
  KEY `publisher_profiles_country_idx` (`country`),
  CONSTRAINT `publisher_profiles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_profiles`
--

LOCK TABLES `publisher_profiles` WRITE;
/*!40000 ALTER TABLE `publisher_profiles` DISABLE KEYS */;
INSERT INTO `publisher_profiles` VALUES ('cmy6ygtm7000k96gpdrl8v5pq','cmy6yg82s000i96gppdartyqc','pubname','bixname','India',NULL,'thisi s hter interoducptjn',NULL,'2026-12-28 07:28:18.415','2026-12-28 07:28:18.415'),('cmy77r48i00018vgp9efw8uai','cmy77r48g00008vgpuifogd29','pb',NULL,'india',NULL,'iamthepublisher@7862',NULL,'2026-12-28 11:48:15.280','2026-12-28 11:48:15.280');
/*!40000 ALTER TABLE `publisher_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_services`
--

DROP TABLE IF EXISTS `publisher_services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `publisher_services` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherWebsiteId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `serviceName` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `serviceType` enum('GUEST_POST','SPONSORED_ARTICLE','LINK_INSERTION','BANNER_ADVERTISEMENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `deliveryTimeDays` int NOT NULL,
  `contentWritingIncluded` tinyint(1) NOT NULL DEFAULT '0',
  `linkType` enum('DOFOLLOW','NOFOLLOW','BOTH','NOT_APPLICABLE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NOT_APPLICABLE',
  `maximumLinks` int DEFAULT NULL,
  `homepageLinkAvailable` tinyint(1) NOT NULL DEFAULT '0',
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `publishingGuidelines` text COLLATE utf8mb4_unicode_ci,
  `additionalConditions` text COLLATE utf8mb4_unicode_ci,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `archivedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `publisher_services_publisherWebsiteId_createdAt_idx` (`publisherWebsiteId`,`createdAt`),
  KEY `publisher_services_publisherWebsiteId_serviceType_isActive_idx` (`publisherWebsiteId`,`serviceType`,`isActive`),
  KEY `publisher_services_isActive_archivedAt_idx` (`isActive`,`archivedAt`),
  CONSTRAINT `publisher_services_publisherWebsiteId_fkey` FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_services`
--

LOCK TABLES `publisher_services` WRITE;
/*!40000 ALTER TABLE `publisher_services` DISABLE KEYS */;
INSERT INTO `publisher_services` VALUES ('cmy6yjnlb000r96gpaimw0r3w','cmy6yhcbg000m96gpxqr157de','Guest post','GUEST_POST',120.00,'USD',5,0,'DOFOLLOW',1,0,'DSFDCDSFDCDSFDCDSFDC','Publishing guidelinesPublishing guidelinesPublishing guidelines',NULL,1,NULL,'2026-12-28 07:30:30.575','2026-12-28 07:30:30.575'),('cmy71raut0002bagpqrxwvoiw','cmy6yhcbg000m96gpxqr157de','Sponsored article','SPONSORED_ARTICLE',90.00,'USD',5,0,'DOFOLLOW',1,0,'thisis sponsored','Publishing guidelines\r\nPublishing guidelines',NULL,1,NULL,'2026-12-28 09:00:26.165','2026-12-28 09:00:26.165'),('cmy729ets0008bagplfk7iw8w','cmy6yhcbg000m96gpxqr157de','Banner advertisement','BANNER_ADVERTISEMENT',5.00,'USD',5,0,'NOT_APPLICABLE',NULL,0,'banner ka adv gets','publishing guildelines','extra conditiona',1,NULL,'2026-12-28 09:14:31.120','2026-12-28 09:14:31.120'),('cmy77tkvo0005wegp35q81ond','cmy77t2pl0004wegpmokhs9sb','Guest post','GUEST_POST',345.00,'USD',9,0,'DOFOLLOW',1,0,'wwwwwwwwwwwwwwwwwwwwwwww','wwwwwwwwwwwwwwwwwwwwwwww','wwwwwwwwwwww',1,NULL,'2026-12-28 11:50:10.164','2026-12-28 11:50:10.164'),('cmy78cqnn000bwegp4taoqpsm','cmy6yhcbg000m96gpxqr157de','Link insertion(by rubikon)','LINK_INSERTION',50.00,'USD',5,0,'DOFOLLOW',1,0,'Link insertion(by rubikon)','Link insertion(by rubikon)','Link insertion(by rubikon)',1,NULL,'2026-12-28 12:05:04.115','2026-12-28 12:05:04.115');
/*!40000 ALTER TABLE `publisher_services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_wallets`
--

DROP TABLE IF EXISTS `publisher_wallets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `publisher_wallets` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `availableBalance` decimal(18,3) NOT NULL DEFAULT '0.000',
  `pendingBalance` decimal(18,3) NOT NULL DEFAULT '0.000',
  `onHoldBalance` decimal(18,3) NOT NULL DEFAULT '0.000',
  `totalEarned` decimal(18,3) NOT NULL DEFAULT '0.000',
  `totalWithdrawn` decimal(18,3) NOT NULL DEFAULT '0.000',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `publisher_wallets_publisherId_currency_key` (`publisherId`,`currency`),
  KEY `publisher_wallets_publisherId_updatedAt_idx` (`publisherId`,`updatedAt`),
  CONSTRAINT `publisher_wallets_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_wallets`
--

LOCK TABLES `publisher_wallets` WRITE;
/*!40000 ALTER TABLE `publisher_wallets` DISABLE KEYS */;
INSERT INTO `publisher_wallets` VALUES ('cmy6yrgh2000y96gppc99i0m9','cmy6yg82s000i96gppdartyqc','USD',5.000,210.000,0.000,215.000,0.000,'2026-12-28 07:36:34.599','2026-12-28 09:31:14.180');
/*!40000 ALTER TABLE `publisher_wallets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_websites`
--

DROP TABLE IF EXISTS `publisher_websites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `publisher_websites` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherProfileId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteUrl` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteNiche` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `monthlyTraffic` int NOT NULL,
  `websiteLanguage` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `targetAudienceCountry` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteDescription` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `websiteLogo` varchar(2048) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `domainRating` int DEFAULT NULL,
  `domainAuthority` int DEFAULT NULL,
  `metricsVerified` tinyint(1) NOT NULL DEFAULT '0',
  `approvalStatus` enum('PENDING','APPROVED','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `rejectionReason` text COLLATE utf8mb4_unicode_ci,
  `reviewedAt` datetime(3) DEFAULT NULL,
  `reviewedById` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `shareSearchConsoleDetails` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `publisher_websites_websiteUrl_key` (`websiteUrl`),
  KEY `publisher_websites_publisherProfileId_createdAt_idx` (`publisherProfileId`,`createdAt`),
  KEY `publisher_websites_approvalStatus_createdAt_idx` (`approvalStatus`,`createdAt`),
  KEY `publisher_websites_reviewedById_idx` (`reviewedById`),
  CONSTRAINT `publisher_websites_publisherProfileId_fkey` FOREIGN KEY (`publisherProfileId`) REFERENCES `publisher_profiles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `publisher_websites_reviewedById_fkey` FOREIGN KEY (`reviewedById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_websites`
--

LOCK TABLES `publisher_websites` WRITE;
/*!40000 ALTER TABLE `publisher_websites` DISABLE KEYS */;
INSERT INTO `publisher_websites` VALUES ('cmy6yhcbg000m96gpxqr157de','cmy6ygtm7000k96gpdrl8v5pq','alphaedge.net.in','https://alphaedge.net.in','General',0,'English','India','Verified website imported from Google Search Console: alphaedge.net.in.',NULL,NULL,NULL,1,'APPROVED',NULL,'2026-12-28 07:29:17.563','cmy6ybz9r0000gugp1f5k134t','2026-12-28 07:28:42.652','2026-12-28 07:29:17.565',1),('cmy77t2pl0004wegpmokhs9sb','cmy77r48i00018vgp9efw8uai','web name','https://localhost:3000','Business & Finance',450,'English','India','thii swebite description',NULL,23,22,0,'APPROVED',NULL,'2026-12-28 11:50:28.572','cmy6ybz9r0000gugp1f5k134t','2026-12-28 11:49:46.617','2026-12-28 11:50:28.576',0);
/*!40000 ALTER TABLE `publisher_websites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `razorpay_webhook_events`
--

DROP TABLE IF EXISTS `razorpay_webhook_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `razorpay_webhook_events` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `eventName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `processedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `payloadHash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  KEY `razorpay_webhook_events_eventName_processedAt_idx` (`eventName`,`processedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `razorpay_webhook_events`
--

LOCK TABLES `razorpay_webhook_events` WRITE;
/*!40000 ALTER TABLE `razorpay_webhook_events` DISABLE KEYS */;
/*!40000 ALTER TABLE `razorpay_webhook_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `userId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `sessions_userId_idx` (`userId`),
  KEY `sessions_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
INSERT INTO `sessions` VALUES ('cmy71phks0000bagpjouln2g9','cmy6ych6p0000migp7cu67gnl','2026-12-29 08:59:01.554','2026-12-28 08:59:01.564'),('cmy71prtl0001bagpyi485l4b','cmy6yg82s000i96gppdartyqc','2026-12-29 08:59:14.839','2026-12-28 08:59:14.841'),('cmy77s7ft0003wegpkbecz6jt','cmy77r48g00008vgpuifogd29','2026-12-29 11:49:06.085','2026-12-28 11:49:06.090'),('cmy77ts2c0006wegpg6e0cjle','cmy6ybz9r0000gugp1f5k134t','2026-12-29 11:50:19.473','2026-12-28 11:50:19.476'),('cmy8bob5z0001l0gpro9q55op','cmy6yg82s000i96gppdartyqc','2026-12-30 06:25:48.929','2026-12-29 06:25:48.935'),('cmy8dzudf0003l0gpe4jqwhn1','cmy6yg82s000i96gppdartyqc','2026-12-30 07:30:46.272','2026-12-29 07:30:46.275');
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stripe_accounts`
--

DROP TABLE IF EXISTS `stripe_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stripe_accounts` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `stripeAccountId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country` char(2) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `defaultCurrency` char(3) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `onboardingCompleted` tinyint(1) NOT NULL DEFAULT '0',
  `chargesEnabled` tinyint(1) NOT NULL DEFAULT '0',
  `payoutsEnabled` tinyint(1) NOT NULL DEFAULT '0',
  `detailsSubmitted` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `stripeTransfersEnabled` tinyint(1) NOT NULL DEFAULT '0',
  `manualPayoutsEnabled` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `stripe_accounts_publisherId_key` (`publisherId`),
  UNIQUE KEY `stripe_accounts_stripeAccountId_key` (`stripeAccountId`),
  CONSTRAINT `stripe_accounts_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stripe_accounts`
--

LOCK TABLES `stripe_accounts` WRITE;
/*!40000 ALTER TABLE `stripe_accounts` DISABLE KEYS */;
/*!40000 ALTER TABLE `stripe_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stripe_webhook_events`
--

DROP TABLE IF EXISTS `stripe_webhook_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stripe_webhook_events` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `eventName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `processedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `payloadHash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  KEY `stripe_webhook_events_eventName_processedAt_idx` (`eventName`,`processedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stripe_webhook_events`
--

LOCK TABLES `stripe_webhook_events` WRITE;
/*!40000 ALTER TABLE `stripe_webhook_events` DISABLE KEYS */;
/*!40000 ALTER TABLE `stripe_webhook_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fullName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('ADVERTISER','ADMIN','PUBLISHER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','INACTIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `country` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lastLoginAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_key` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('cmy6ybz9r0000gugp1f5k134t','Admin','admin@gmail.com','$2b$12$NQT3v58ocpeTj7Sfcl5u/.Vrj5uwdn./GGw0d39sDfSAM7IqYTQjO','ADMIN','ACTIVE','Not specified','2026-12-28 11:50:19.478','2026-12-28 07:24:32.463','2026-12-28 11:50:19.480'),('cmy6ych6p0000migp7cu67gnl','Advertiser','advertiser@gmail.com','$2b$12$p/my0zbeUPm32zPJuUqZYOO8hNdhtPDKo8LOObbzz7uLjBfIFQYi.','ADVERTISER','ACTIVE','india','2026-12-29 05:15:03.608','2026-12-28 07:24:55.681','2026-12-29 05:15:03.615'),('cmy6yg82s000i96gppdartyqc','Rubikon','rubikonsoftwarelabs@gmail.com','$2b$12$P8.IreHokh7rcovW6oMibuwsjg1/AFLA5nMmzg.2rYhman7CVB62.','PUBLISHER','ACTIVE','India','2026-12-29 07:30:46.277','2026-12-28 07:27:50.500','2026-12-29 07:30:46.278'),('cmy77r48g00008vgpuifogd29','publosher','publisher@gmail.com','$2b$12$TVFapm5idDhE9h1yoW2bB.7nZPY3CAQ7viwWtUhkZWLyYCXgZ8UGy','PUBLISHER','ACTIVE','india','2026-12-28 11:49:06.092','2026-12-28 11:48:15.280','2026-12-28 11:49:06.097');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wallet_transactions`
--

DROP TABLE IF EXISTS `wallet_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wallet_transactions` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `walletId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `orderId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payoutRequestId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `type` enum('ORDER_EARNING','PAYOUT_REQUEST','PAYOUT_COMPLETED','PAYOUT_FAILED','REFUND_DEDUCTION','ADMIN_ADJUSTMENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('COMPLETED','PENDING','PROCESSING','FAILED','ON_HOLD') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `amount` decimal(18,3) NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `referenceId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `paymentAttemptId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `wallet_transactions_referenceId_key` (`referenceId`),
  KEY `wallet_transactions_publisherId_createdAt_idx` (`publisherId`,`createdAt`),
  KEY `wallet_transactions_walletId_createdAt_idx` (`walletId`,`createdAt`),
  KEY `wallet_transactions_orderId_type_status_idx` (`orderId`,`type`,`status`),
  KEY `wallet_transactions_payoutRequestId_type_idx` (`payoutRequestId`,`type`),
  KEY `wallet_transactions_paymentAttemptId_type_idx` (`paymentAttemptId`,`type`),
  CONSTRAINT `wallet_transactions_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_paymentAttemptId_fkey` FOREIGN KEY (`paymentAttemptId`) REFERENCES `payment_attempts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_payoutRequestId_fkey` FOREIGN KEY (`payoutRequestId`) REFERENCES `payout_requests` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_publisherId_fkey` FOREIGN KEY (`publisherId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `wallet_transactions_walletId_fkey` FOREIGN KEY (`walletId`) REFERENCES `publisher_wallets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wallet_transactions`
--

LOCK TABLES `wallet_transactions` WRITE;
/*!40000 ALTER TABLE `wallet_transactions` DISABLE KEYS */;
INSERT INTO `wallet_transactions` VALUES ('cmy6yrgh6000z96gpys5r4v55','cmy6yrgh2000y96gppc99i0m9','cmy6yg82s000i96gppdartyqc','cmy6yqizr000w96gpwuifox1h',NULL,'ORDER_EARNING','PENDING',120.000,'USD','Publisher earning for order cmy6yqizr000w96gpwuifox1h','order-earning:cmy6yqizt000x96gpu9fsfi3r','2026-12-28 07:36:34.602','2026-12-28 07:36:34.602','cmy6yqizt000x96gpu9fsfi3r'),('cmy726iww0007bagpw2klucwx','cmy6yrgh2000y96gppc99i0m9','cmy6yg82s000i96gppdartyqc','cmy725r1h0005bagp6ppq7z0c',NULL,'ORDER_EARNING','PENDING',90.000,'USD','Publisher earning for order cmy725r1h0005bagp6ppq7z0c','order-earning:cmy725r1j0006bagpy5dq4pa5','2026-12-28 09:12:16.448','2026-12-28 09:12:16.448','cmy725r1j0006bagpy5dq4pa5'),('cmy72b1x4000cbagpvjobmzer','cmy6yrgh2000y96gppc99i0m9','cmy6yg82s000i96gppdartyqc','cmy72ae3u000abagpo7vy4hqq',NULL,'ORDER_EARNING','COMPLETED',5.000,'USD','Publisher earning for order cmy72ae3u000abagpo7vy4hqq','order-earning:cmy72ae3x000bbagpfln9k7fy','2026-12-28 09:15:47.704','2026-12-28 09:31:14.165','cmy72ae3x000bbagpfln9k7fy');
/*!40000 ALTER TABLE `wallet_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `website_reviews`
--

DROP TABLE IF EXISTS `website_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `website_reviews` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publisherWebsiteId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `adminId` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','APPROVED','REJECTED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `rejectionReason` text COLLATE utf8mb4_unicode_ci,
  `reviewedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `website_reviews_publisherWebsiteId_reviewedAt_idx` (`publisherWebsiteId`,`reviewedAt`),
  KEY `website_reviews_adminId_reviewedAt_idx` (`adminId`,`reviewedAt`),
  CONSTRAINT `website_reviews_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `website_reviews_publisherWebsiteId_fkey` FOREIGN KEY (`publisherWebsiteId`) REFERENCES `publisher_websites` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `website_reviews`
--

LOCK TABLES `website_reviews` WRITE;
/*!40000 ALTER TABLE `website_reviews` DISABLE KEYS */;
INSERT INTO `website_reviews` VALUES ('cmy6yi39c000q96gp4b1tubzp','cmy6yhcbg000m96gpxqr157de','cmy6ybz9r0000gugp1f5k134t','APPROVED',NULL,'2026-12-28 07:29:17.568'),('cmy77tz3c0007wegpydf0cbjs','cmy77t2pl0004wegpmokhs9sb','cmy6ybz9r0000gugp1f5k134t','APPROVED',NULL,'2026-12-28 11:50:28.585');
/*!40000 ALTER TABLE `website_reviews` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-29 14:33:29
