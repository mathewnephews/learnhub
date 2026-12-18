ALTER TABLE `courses` ADD `audience_nl` text;--> statement-breakpoint
ALTER TABLE `courses` ADD `audience_fr` text;--> statement-breakpoint
ALTER TABLE `courses` ADD `audience_en` text;--> statement-breakpoint
ALTER TABLE `courses` ADD `requirements_nl` text;--> statement-breakpoint
ALTER TABLE `courses` ADD `requirements_fr` text;--> statement-breakpoint
ALTER TABLE `courses` ADD `requirements_en` text;--> statement-breakpoint
ALTER TABLE `providers` ADD `city` text;--> statement-breakpoint
ALTER TABLE `providers` ADD `about_nl` text;--> statement-breakpoint
ALTER TABLE `providers` ADD `about_fr` text;--> statement-breakpoint
ALTER TABLE `providers` ADD `about_en` text;--> statement-breakpoint
ALTER TABLE `providers` ADD `recognitions` text;--> statement-breakpoint
ALTER TABLE `providers` ADD `sponsored` integer DEFAULT false NOT NULL;