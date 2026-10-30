CREATE TABLE `campaign_files` (
	`id` varchar(36) NOT NULL,
	`campaign_id` varchar(36) NOT NULL,
	`kind` enum('shared','bundle') NOT NULL,
	`filename` varchar(255) NOT NULL,
	`size` int NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `campaign_files_id` PRIMARY KEY(`id`),
	CONSTRAINT `cf_campaign_kind_name_uq` UNIQUE(`campaign_id`,`kind`,`filename`)
);
--> statement-breakpoint
CREATE TABLE `campaign_recipients` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`campaign_id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`data` longtext NOT NULL,
	`status` enum('pending','sent','failed','skipped') NOT NULL DEFAULT 'pending',
	`attempts` int NOT NULL DEFAULT 0,
	`message_id` varchar(255),
	`error` text,
	`sent_at` datetime,
	CONSTRAINT `campaign_recipients_id` PRIMARY KEY(`id`),
	CONSTRAINT `cr_campaign_email_uq` UNIQUE(`campaign_id`,`email`)
);
--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`name` varchar(160) NOT NULL,
	`account_id` varchar(36),
	`list_id` varchar(36),
	`from_name` varchar(120) NOT NULL DEFAULT '',
	`from_local` varchar(64) NOT NULL DEFAULT '',
	`reply_to` varchar(255) NOT NULL DEFAULT '',
	`subject` varchar(500) NOT NULL DEFAULT '',
	`editor_mode` enum('design','html') NOT NULL DEFAULT 'design',
	`html` longtext NOT NULL DEFAULT '',
	`design` longtext,
	`recipient_file_pattern` varchar(255) NOT NULL DEFAULT '',
	`recipient_file_rename` varchar(255) NOT NULL DEFAULT '',
	`status` enum('draft','queued','sending','paused','completed','canceled','failed') NOT NULL DEFAULT 'draft',
	`total` int NOT NULL DEFAULT 0,
	`sent` int NOT NULL DEFAULT 0,
	`failed` int NOT NULL DEFAULT 0,
	`skipped` int NOT NULL DEFAULT 0,
	`last_error` text,
	`locked_by` varchar(64),
	`locked_at` datetime,
	`started_at` datetime,
	`finished_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `campaigns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contacts` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`list_id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`data` longtext NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `contacts_id` PRIMARY KEY(`id`),
	CONSTRAINT `contact_list_email_uq` UNIQUE(`list_id`,`email`)
);
--> statement-breakpoint
CREATE TABLE `lists` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`name` varchar(160) NOT NULL,
	`columns` longtext NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `lists_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mailgun_accounts` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`label` varchar(120) NOT NULL,
	`domain` varchar(255) NOT NULL,
	`region` enum('us','eu') NOT NULL,
	`api_key_enc` text NOT NULL,
	`api_key_hint` varchar(12) NOT NULL,
	`default_from_name` varchar(120) NOT NULL,
	`default_from_local` varchar(64) NOT NULL,
	`verified_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `mailgun_accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `suppressions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`reason` enum('unsubscribe','bounce','complaint','manual') NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `suppressions_id` PRIMARY KEY(`id`),
	CONSTRAINT `supp_user_email_uq` UNIQUE(`user_id`,`email`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(100) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE INDEX `cr_campaign_status_idx` ON `campaign_recipients` (`campaign_id`,`status`);--> statement-breakpoint
CREATE INDEX `camp_user_idx` ON `campaigns` (`user_id`);--> statement-breakpoint
CREATE INDEX `camp_status_idx` ON `campaigns` (`status`);--> statement-breakpoint
CREATE INDEX `list_user_idx` ON `lists` (`user_id`);--> statement-breakpoint
CREATE INDEX `mg_user_idx` ON `mailgun_accounts` (`user_id`);