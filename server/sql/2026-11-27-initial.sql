-- Careers database — first setup (run once in phpMyAdmin on dynamicd_careers).
-- Then run the later files in this folder in date order.

-- Job openings shown on the Careers page and managed from the admin page
CREATE TABLE jobs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(150) NOT NULL,
  division    VARCHAR(100) NOT NULL,
  location    VARCHAR(150) NOT NULL,
  job_type    VARCHAR(50)  NOT NULL DEFAULT 'Full Time',
  description TEXT NULL,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,      -- 0 = hidden from the website
  sort_order  INT          NOT NULL DEFAULT 0,      -- lower shows first
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_active_sort (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per application (CV + expected salary)
CREATE TABLE applications (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_id            INT UNSIGNED NULL,
  job_title         VARCHAR(150) NOT NULL,          -- kept even if the job is deleted later
  expected_salary   INT UNSIGNED NOT NULL,          -- monthly amount
  salary_currency   CHAR(3)      NOT NULL DEFAULT 'AED',
  cv_original_name  VARCHAR(255) NOT NULL,          -- file name the applicant uploaded
  cv_stored_name    VARCHAR(255) NOT NULL,          -- safe unique name we save it as
  cv_sharepoint_url VARCHAR(1000) NULL,             -- link to the file in SharePoint
  upload_status     ENUM('pending','uploaded','failed') NOT NULL DEFAULT 'pending',
  review_status     ENUM('new','reviewed','shortlisted','rejected') NOT NULL DEFAULT 'new',
  ip_address        VARCHAR(45)  NULL,              -- for spam control
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_job (job_id),
  KEY idx_created (created_at),
  CONSTRAINT fk_app_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- People who can log in to the admin page (first account is created by ddadmin/setup.php)
CREATE TABLE admin_users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(60)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  last_login_at TIMESTAMP    NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Starting job openings
INSERT INTO jobs (title, division, location, job_type, sort_order) VALUES
('Senior MEP Project Engineer', 'Electromechanical', 'Business Bay, Dubai', 'Full Time', 1),
('HV Commissioning Engineer',   'Electrical & Power', 'Jebel Ali, Dubai',   'Full Time', 2),
('SCADA / PLC Programmer',      'Automation',         'Business Bay, Dubai', 'Full Time', 3),
('QHSE Officer',                'Group',              'Site-based, UAE',     'Full Time', 4),
('Interior Fit-Out Foreman',    'Interiors',          'Downtown Dubai',      'Contract',  5);
