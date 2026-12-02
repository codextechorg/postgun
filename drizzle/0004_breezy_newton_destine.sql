CREATE TABLE `admin_actions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`admin_id` varchar(36) NOT NULL,
	`target_user_id` varchar(36),
	`action` varchar(48) NOT NULL,
	`detail` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `admin_actions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`kind` enum('subscription','lifetime') NOT NULL,
	`paypal_subscription_id` varchar(64),
	`paypal_order_id` varchar(64),
	`paypal_payment_id` varchar(64) NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`currency` varchar(3) NOT NULL,
	`refunded_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `payments_id` PRIMARY KEY(`id`),
	CONSTRAINT `pay_paypal_uq` UNIQUE(`paypal_payment_id`)
);
--> statement-breakpoint
CREATE TABLE `paypal_events` (
	`event_id` varchar(64) NOT NULL,
	`type` varchar(64) NOT NULL,
	`received_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `paypal_events_event_id` PRIMARY KEY(`event_id`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`paypal_subscription_id` varchar(64) NOT NULL,
	`status` varchar(32) NOT NULL,
	`next_billing_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sub_paypal_uq` UNIQUE(`paypal_subscription_id`)
);
--> statement-breakpoint
CREATE TABLE `user_usage` (
	`user_id` varchar(36) NOT NULL,
	`period` varchar(7) NOT NULL,
	`emails_sent` int NOT NULL DEFAULT 0,
	CONSTRAINT `user_usage_user_id_period_pk` PRIMARY KEY(`user_id`,`period`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `role` enum('user','admin') DEFAULT 'user' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `plan` enum('free','pro') DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `plan_source` enum('subscription','lifetime','admin');--> statement-breakpoint
ALTER TABLE `users` ADD `plan_expires_at` datetime;--> statement-breakpoint
ALTER TABLE `users` ADD `custom_monthly_limit` int;--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_at` datetime;--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_reason` varchar(255);--> statement-breakpoint
ALTER TABLE `users` ADD `last_login_at` datetime;--> statement-breakpoint
ALTER TABLE `users` ADD `last_seen_at` datetime;--> statement-breakpoint
CREATE INDEX `aa_target_idx` ON `admin_actions` (`target_user_id`);--> statement-breakpoint
CREATE INDEX `pay_user_idx` ON `payments` (`user_id`);--> statement-breakpoint
CREATE INDEX `sub_user_idx` ON `subscriptions` (`user_id`);