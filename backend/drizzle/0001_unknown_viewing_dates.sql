PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_diary_entries` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`media_type` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`season_number` integer,
	`title` text NOT NULL,
	`poster_path` text,
	`first_watched_at` integer,
	`last_watched_at` integer,
	`rating` integer,
	`comment` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "diary_entries_media_type_check" CHECK("__new_diary_entries"."media_type" in ('movie', 'tv')),
	CONSTRAINT "diary_entries_rating_check" CHECK("__new_diary_entries"."rating" between 1 and 10)
);
--> statement-breakpoint
INSERT INTO `__new_diary_entries`("id", "user_id", "media_type", "tmdb_id", "season_number", "title", "poster_path", "first_watched_at", "last_watched_at", "rating", "comment") SELECT "id", "user_id", "media_type", "tmdb_id", "season_number", "title", "poster_path", "first_watched_at", "last_watched_at", "rating", "comment" FROM `diary_entries`;--> statement-breakpoint
DROP TABLE `diary_entries`;--> statement-breakpoint
ALTER TABLE `__new_diary_entries` RENAME TO `diary_entries`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `diary_entries_season_idx` ON `diary_entries` (`user_id`,`media_type`,`tmdb_id`,`season_number`);--> statement-breakpoint
CREATE UNIQUE INDEX `diary_entries_title_idx` ON `diary_entries` (`user_id`,`media_type`,`tmdb_id`) WHERE "diary_entries"."season_number" is null;