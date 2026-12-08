CREATE TABLE `song_play` (
	`id` text PRIMARY KEY NOT NULL,
	`band_id` text NOT NULL,
	`song_id` text NOT NULL,
	`user_id` text NOT NULL,
	`instrument` text NOT NULL,
	`played_at` integer NOT NULL,
	FOREIGN KEY (`band_id`) REFERENCES `band`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`song_id`) REFERENCES `song`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `song_play_user_song_idx` ON `song_play` (`user_id`,`song_id`,`played_at`);