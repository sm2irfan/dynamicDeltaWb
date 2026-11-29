-- Automatic OneDrive retries (run once in phpMyAdmin on dynamicd_careers).
-- Adds attempt tracking to applications; existing rows are kept unchanged.

ALTER TABLE applications
  ADD COLUMN upload_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER upload_status,  -- tries so far (max 4)
  ADD COLUMN upload_error    VARCHAR(500) NULL AFTER upload_attempts,                 -- last failure, in plain words
  ADD COLUMN next_retry_at   TIMESTAMP NULL AFTER upload_error,                       -- when the cron job tries again
  ADD KEY idx_retry (upload_status, next_retry_at);
