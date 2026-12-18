CREATE TABLE `emails` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`to` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `quote_invites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_id` integer NOT NULL,
	`provider_id` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `quote_requests`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`provider_id`) REFERENCES `providers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quote_invites_token_unique` ON `quote_invites` (`token`);--> statement-breakpoint
CREATE UNIQUE INDEX `quote_invites_request_provider_idx` ON `quote_invites` (`request_id`,`provider_id`);--> statement-breakpoint
CREATE TABLE `quotes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_id` integer NOT NULL,
	`provider_id` integer NOT NULL,
	`total_cents` integer NOT NULL,
	`dates` text NOT NULL,
	`message` text,
	`status` text DEFAULT 'open' NOT NULL,
	`commission_bps` integer,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `quote_requests`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`provider_id`) REFERENCES `providers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quotes_request_provider_idx` ON `quotes` (`request_id`,`provider_id`);--> statement-breakpoint
ALTER TABLE `quote_requests` ADD `token` text;--> statement-breakpoint
ALTER TABLE `quote_requests` ADD `locale` text DEFAULT 'nl' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `quote_requests_token_unique` ON `quote_requests` (`token`);