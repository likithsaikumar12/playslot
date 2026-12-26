-- PlaySlot schema snapshot (MariaDB 10.4), structure only.
-- No private user records, bookings, credentials or payments are included.

CREATE TABLE `account_preferences` (
  `user_id` bigint(20) NOT NULL,
  `activity_emails` tinyint(1) NOT NULL DEFAULT 0,
  `product_updates` tinyint(1) NOT NULL DEFAULT 0,
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `bookings` (
  `id` bigint(20) NOT NULL,
  `booked_at` datetime(6) NOT NULL,
  `status` enum('PENDING_PAYMENT','CONFIRMED','CANCELLED','EXPIRED') NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `player_id` bigint(20) NOT NULL,
  `slot_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `payments` (
  `id` bigint(20) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `paid_at` datetime(6) NOT NULL,
  `payment_method` enum('CREDIT_CARD','DEBIT_CARD','NET_BANKING','UPI','WALLET') NOT NULL,
  `status` enum('FAILED','REFUNDED','SUCCESS') NOT NULL,
  `transaction_id` varchar(255) NOT NULL,
  `booking_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `schedule_overrides` (
  `id` bigint(20) NOT NULL,
  `override_date` date NOT NULL,
  `end_time` time DEFAULT NULL,
  `hourly_rate` decimal(10,2) DEFAULT NULL,
  `override_type` enum('BLOCKED','CLOSED','CUSTOM_HOURS','CUSTOM_PRICE') NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `start_time` time DEFAULT NULL,
  `venue_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `slots` (
  `id` bigint(20) NOT NULL,
  `date` date NOT NULL,
  `end_time` time NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `start_time` time NOT NULL,
  `status` enum('AVAILABLE','RESERVED','BOOKED','BLOCKED') NOT NULL,
  `venue_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sports` (
  `id` bigint(20) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `users` (
  `id` bigint(20) NOT NULL,
  `approved` bit(1) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `email` varchar(150) NOT NULL,
  `enabled` bit(1) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `role` enum('ADMIN','OWNER','PLAYER') NOT NULL,
  `updated_at` datetime(6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `venues` (
  `id` bigint(20) NOT NULL,
  `active` bit(1) NOT NULL,
  `address` varchar(255) NOT NULL,
  `city` varchar(255) NOT NULL,
  `description` varchar(2000) DEFAULT NULL,
  `image_url` varchar(255) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `price_per_hour` decimal(10,2) NOT NULL,
  `sport_type` enum('BADMINTON','BASKETBALL','CRICKET','FOOTBALL','MULTI_SPORT','OTHER','PICKLEBALL','TENNIS','VOLLEYBALL') NOT NULL,
  `owner_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `venue_schedules` (
  `id` bigint(20) NOT NULL,
  `closing_time` time NOT NULL,
  `day_of_week` enum('FRIDAY','MONDAY','SATURDAY','SUNDAY','THURSDAY','TUESDAY','WEDNESDAY') NOT NULL,
  `enabled` bit(1) NOT NULL,
  `hourly_rate` decimal(10,2) NOT NULL,
  `opening_time` time NOT NULL,
  `venue_id` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `account_preferences`
  ADD PRIMARY KEY (`user_id`);

ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`);

ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`);

ALTER TABLE `schedule_overrides`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_override_venue_date` (`venue_id`,`override_date`);

ALTER TABLE `slots`
  ADD PRIMARY KEY (`id`),
  ADD KEY `FKbffemrnnie6i9mnonytu4wy4x` (`venue_id`);

ALTER TABLE `sports`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `UKtj61or3k005spbrx0lgjpwtde` (`name`);

ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `UK6dotkott2kjsp8vw4d0m25fb7` (`email`);

ALTER TABLE `venues`
  ADD PRIMARY KEY (`id`),
  ADD KEY `FKq22to1hxop8unjpmeawieega6` (`owner_id`);

ALTER TABLE `venue_schedules`
  ADD PRIMARY KEY (`id`);

ALTER TABLE `bookings`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `payments`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `schedule_overrides`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `slots`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `sports`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `users`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `venues`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `venue_schedules`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT;

ALTER TABLE `account_preferences`
  ADD CONSTRAINT `fk_account_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

ALTER TABLE `slots`
  ADD CONSTRAINT `FKbffemrnnie6i9mnonytu4wy4x` FOREIGN KEY (`venue_id`) REFERENCES `venues` (`id`);

ALTER TABLE `venues`
  ADD CONSTRAINT `FKq22to1hxop8unjpmeawieega6` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`);
