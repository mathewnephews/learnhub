CREATE TABLE `bookings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reference` text NOT NULL,
	`session_id` integer NOT NULL,
	`company_name` text NOT NULL,
	`vat_number` text,
	`contact_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`purchase_order` text,
	`seats` integer NOT NULL,
	`unit_price_cents` integer NOT NULL,
	`vat_rate_bps` integer NOT NULL,
	`locale` text NOT NULL,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_reference_idx` ON `bookings` (`reference`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`icon` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`name_nl` text NOT NULL,
	`name_fr` text NOT NULL,
	`name_en` text NOT NULL,
	`desc_nl` text NOT NULL,
	`desc_fr` text NOT NULL,
	`desc_en` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `courses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`category_id` text NOT NULL,
	`title_nl` text NOT NULL,
	`title_fr` text NOT NULL,
	`title_en` text NOT NULL,
	`summary_nl` text NOT NULL,
	`summary_fr` text NOT NULL,
	`summary_en` text NOT NULL,
	`duration_nl` text NOT NULL,
	`duration_fr` text NOT NULL,
	`duration_en` text NOT NULL,
	`certificate_nl` text NOT NULL,
	`certificate_fr` text NOT NULL,
	`certificate_en` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `courses_slug_unique` ON `courses` (`slug`);--> statement-breakpoint
CREATE INDEX `courses_category_idx` ON `courses` (`category_id`);--> statement-breakpoint
CREATE TABLE `offers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`course_id` integer NOT NULL,
	`provider_id` integer NOT NULL,
	`city` text,
	`country` text NOT NULL,
	`format` text NOT NULL,
	`language` text NOT NULL,
	`price_cents` integer NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`provider_id`) REFERENCES `providers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `offers_course_idx` ON `offers` (`course_id`);--> statement-breakpoint
CREATE INDEX `offers_provider_idx` ON `offers` (`provider_id`);--> statement-breakpoint
CREATE TABLE `participants` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` integer NOT NULL,
	`full_name` text NOT NULL,
	`email` text,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `provider_applications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`organisation` text NOT NULL,
	`website` text,
	`contact_name` text NOT NULL,
	`email` text NOT NULL,
	`country` text NOT NULL,
	`topics` text,
	`course_count` integer,
	`recognitions` text,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `providers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`country` text NOT NULL,
	`website` text,
	`email` text NOT NULL,
	`commission_bps` integer DEFAULT 1500 NOT NULL,
	`verified` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `providers_slug_unique` ON `providers` (`slug`);--> statement-breakpoint
CREATE TABLE `quote_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`topic` text NOT NULL,
	`participants` integer NOT NULL,
	`period` text,
	`postcode` text NOT NULL,
	`country` text NOT NULL,
	`language` text NOT NULL,
	`notes` text,
	`company_name` text NOT NULL,
	`email` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`offer_id` integer NOT NULL,
	`start_date` text NOT NULL,
	`seats_total` integer NOT NULL,
	`seats_taken` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sessions_offer_idx` ON `sessions` (`offer_id`);--> statement-breakpoint
CREATE INDEX `sessions_date_idx` ON `sessions` (`start_date`);