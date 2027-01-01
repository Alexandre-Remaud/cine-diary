CREATE TABLE `recap_shares` (
	`user_id` integer NOT NULL,
	`year` integer NOT NULL,
	`token` text NOT NULL,
	PRIMARY KEY(`user_id`, `year`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recap_shares_token_unique` ON `recap_shares` (`token`);--> statement-breakpoint
CREATE TABLE `title_details` (
	`media_type` text NOT NULL,
	`tmdb_id` integer NOT NULL,
	`runtime` integer,
	`seasons` text NOT NULL,
	`genres` text NOT NULL,
	`details_at` integer NOT NULL,
	PRIMARY KEY(`media_type`, `tmdb_id`),
	CONSTRAINT "title_details_media_type_check" CHECK("title_details"."media_type" in ('movie', 'tv'))
);
