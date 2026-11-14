CREATE TABLE `health_samples` (
	`id` text PRIMARY KEY NOT NULL,
	`app_id` text NOT NULL,
	`ok` integer NOT NULL,
	`status` integer,
	`checked_at` integer NOT NULL,
	FOREIGN KEY (`app_id`) REFERENCES `apps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `health_samples_time_idx` ON `health_samples` (`checked_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `health_samples_app_time_unique` ON `health_samples` (`app_id`,`checked_at`);