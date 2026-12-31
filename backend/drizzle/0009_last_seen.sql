ALTER TABLE `users` ADD `last_seen_at` integer;--> statement-breakpoint
-- A session is renewed for 30 days at each day of visit
UPDATE `users` SET `last_seen_at` = (SELECT max(`expires_at`) - 2592000000 FROM `sessions` WHERE `sessions`.`user_id` = `users`.`id`);
