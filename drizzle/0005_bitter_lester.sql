CREATE TABLE `auth_attempts` (
	`attempt_key` varchar(64) NOT NULL,
	`window_start` datetime NOT NULL,
	`count` int NOT NULL DEFAULT 0,
	CONSTRAINT `auth_attempts_attempt_key_window_start_pk` PRIMARY KEY(`attempt_key`,`window_start`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `session_version` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `must_change_password` boolean DEFAULT false NOT NULL;