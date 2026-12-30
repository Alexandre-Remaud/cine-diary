CREATE TABLE `diary_entries` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`media_type` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`season_number` integer,
	`title` text NOT NULL,
	`poster_path` text,
	`first_watched_at` integer NOT NULL,
	`last_watched_at` integer NOT NULL,
	`rating` integer,
	`comment` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "diary_entries_media_type_check" CHECK("diary_entries"."media_type" in ('movie', 'tv')),
	CONSTRAINT "diary_entries_rating_check" CHECK("diary_entries"."rating" between 1 and 10)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `diary_entries_season_idx` ON `diary_entries` (`user_id`,`media_type`,`tmdb_id`,`season_number`);--> statement-breakpoint
CREATE UNIQUE INDEX `diary_entries_title_idx` ON `diary_entries` (`user_id`,`media_type`,`tmdb_id`) WHERE "diary_entries"."season_number" is null;--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `watchlist_entries` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`media_type` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`title` text NOT NULL,
	`poster_path` text,
	`added_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "watchlist_entries_media_type_check" CHECK("watchlist_entries"."media_type" in ('movie', 'tv'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `watchlist_entries_target_idx` ON `watchlist_entries` (`user_id`,`media_type`,`tmdb_id`);