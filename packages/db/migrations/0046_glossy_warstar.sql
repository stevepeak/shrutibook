CREATE TABLE `community_event` (
	`id` text PRIMARY KEY NOT NULL,
	`town` text NOT NULL,
	`name` text NOT NULL,
	`host` text NOT NULL,
	`date` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text,
	`venue` text,
	`description` text NOT NULL,
	`cost` text NOT NULL,
	`cost_details` text,
	`registration_url` text,
	`flyer_url` text,
	`contact_email` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer NOT NULL,
	`reviewed_at` integer
);
--> statement-breakpoint
CREATE INDEX `community_event_status_date_idx` ON `community_event` (`status`,`date`);--> statement-breakpoint
CREATE TABLE `community_event_image` (
	`id` text PRIMARY KEY NOT NULL,
	`community_event_id` text NOT NULL,
	`url` text NOT NULL,
	`is_ai_generated` integer NOT NULL,
	`position` integer NOT NULL,
	FOREIGN KEY (`community_event_id`) REFERENCES `community_event`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `community_event_image_event_idx` ON `community_event_image` (`community_event_id`);