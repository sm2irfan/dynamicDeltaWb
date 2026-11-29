-- Website settings changed from the admin page (run once in phpMyAdmin on dynamicd_careers).
-- First use: the Home page background picture (setting_key 'home_hero_image').
-- No row = the built-in default picture is used.

CREATE TABLE site_settings (
  setting_key   VARCHAR(60) NOT NULL PRIMARY KEY,
  setting_value TEXT NULL,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
