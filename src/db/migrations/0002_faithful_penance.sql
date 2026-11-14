ALTER TABLE `apps` ADD `health_check_url` text;--> statement-breakpoint
ALTER TABLE `apps` ADD `health_check_method` text DEFAULT 'GET' NOT NULL;--> statement-breakpoint
ALTER TABLE `apps` ADD `health_check_interval` integer DEFAULT 60 NOT NULL;