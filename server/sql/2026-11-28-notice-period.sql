-- Notice period on applications (run once in phpMyAdmin on dynamicd_careers).
-- Stored as days: 0 = immediately available, 30 = 1 month, 60 = 2 months, 90 = 3 months,
-- or any number of days the applicant typed (1–365). NULL for applications sent before this change.

ALTER TABLE applications
  ADD COLUMN notice_days SMALLINT UNSIGNED NULL AFTER salary_currency,
  ADD KEY idx_notice (notice_days);
