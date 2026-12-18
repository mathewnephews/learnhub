DROP INDEX "bookings_reference_idx";--> statement-breakpoint
DROP INDEX "courses_slug_unique";--> statement-breakpoint
DROP INDEX "courses_category_idx";--> statement-breakpoint
DROP INDEX "offers_course_idx";--> statement-breakpoint
DROP INDEX "offers_provider_idx";--> statement-breakpoint
DROP INDEX "providers_slug_unique";--> statement-breakpoint
DROP INDEX "sessions_offer_idx";--> statement-breakpoint
DROP INDEX "sessions_date_idx";--> statement-breakpoint
ALTER TABLE `bookings` ALTER COLUMN "unit_price_cents" TO "unit_price_cents" integer;--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_reference_idx` ON `bookings` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `courses_slug_unique` ON `courses` (`slug`);--> statement-breakpoint
CREATE INDEX `courses_category_idx` ON `courses` (`category_id`);--> statement-breakpoint
CREATE INDEX `offers_course_idx` ON `offers` (`course_id`);--> statement-breakpoint
CREATE INDEX `offers_provider_idx` ON `offers` (`provider_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `providers_slug_unique` ON `providers` (`slug`);--> statement-breakpoint
CREATE INDEX `sessions_offer_idx` ON `sessions` (`offer_id`);--> statement-breakpoint
CREATE INDEX `sessions_date_idx` ON `sessions` (`start_date`);--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "summary_nl" TO "summary_nl" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "summary_fr" TO "summary_fr" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "summary_en" TO "summary_en" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "duration_nl" TO "duration_nl" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "duration_fr" TO "duration_fr" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "duration_en" TO "duration_en" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "certificate_nl" TO "certificate_nl" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "certificate_fr" TO "certificate_fr" text;--> statement-breakpoint
ALTER TABLE `courses` ALTER COLUMN "certificate_en" TO "certificate_en" text;--> statement-breakpoint
ALTER TABLE `courses` ADD `code` text;--> statement-breakpoint
ALTER TABLE `offers` ALTER COLUMN "price_cents" TO "price_cents" integer;--> statement-breakpoint
ALTER TABLE `sessions` ADD `external_id` text;