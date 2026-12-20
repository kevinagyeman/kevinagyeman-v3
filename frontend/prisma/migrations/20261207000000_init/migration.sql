-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(150) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `users_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `information` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `first_name` VARCHAR(255) NOT NULL,
    `last_name` VARCHAR(255) NULL,
    `role` VARCHAR(255) NULL,
    `main_link` VARCHAR(255) NULL,
    `email` VARCHAR(254) NULL,
    `summary` TEXT NULL,
    `about` TEXT NULL,
    `skills` TEXT NULL,
    `links` TEXT NULL,
    `image` VARCHAR(500) NULL,
    `resume` VARCHAR(500) NULL,
    `location` VARCHAR(255) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `is_published` BOOLEAN NOT NULL DEFAULT false,
    `start_date` DATE NOT NULL,
    `end_date` DATE NULL,
    `is_present_date` BOOLEAN NULL,
    `title` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `short_description` TEXT NULL,
    `skills` TEXT NULL,
    `links` TEXT NULL,
    `image` VARCHAR(500) NULL,

    INDEX `projects_start_date_idx`(`start_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `files` (
    `id` VARCHAR(36) NOT NULL,
    `filename` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `size` INTEGER NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

