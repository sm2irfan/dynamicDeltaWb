-- Projects managed from the admin page (run once in phpMyAdmin on dynamicd_careers).

-- One row per project shown on the Projects page (and, if chosen, the Home page)
CREATE TABLE projects (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(150) NOT NULL,
  sector       VARCHAR(60)  NOT NULL,                 -- e.g. Residential, Commercial
  location     VARCHAR(150) NOT NULL,
  year         VARCHAR(10)  NULL,                     -- '' / NULL = not shown
  scope        VARCHAR(150) NOT NULL,                 -- e.g. Full MEP Package
  description  TEXT NULL,
  placeholder_image_url VARCHAR(500) NULL,            -- stock photo, used only while no photos are uploaded
  is_active    TINYINT(1) NOT NULL DEFAULT 1,         -- 0 = hidden from the website
  show_on_home TINYINT(1) NOT NULL DEFAULT 0,         -- 1 = also in "Selected Work" on the Home page
  sort_order   INT NOT NULL DEFAULT 0,                -- lower shows first
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_active_sort (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uploaded photos; each is stored as 3 web sizes: <file_base>-full / -card / -thumb
CREATE TABLE project_photos (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id  INT UNSIGNED NOT NULL,
  file_base   VARCHAR(80)  NOT NULL,                  -- random name, e.g. 20261129-8f3a9c1d2e4b
  file_ext    VARCHAR(5)   NOT NULL DEFAULT 'webp',   -- webp (or jpg if the server can't make webp)
  width       SMALLINT UNSIGNED NOT NULL,             -- of the "full" size
  height      SMALLINT UNSIGNED NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,                 -- lowest = cover photo
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_project_sort (project_id, sort_order),
  CONSTRAINT fk_photo_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Starting content: Kyoto (upload its photos in the admin page — it appears on the website
-- once it has at least one photo) and the 6 placeholder projects with stock photos, kept until
-- real projects replace them. The first 4 placeholders are on the Home page, as now.
INSERT INTO projects (title, sector, location, year, scope, placeholder_image_url, show_on_home, sort_order) VALUES
('Kyoto Residential Building', 'Residential', 'Al Barsha South 3, Dubai', NULL, 'Full MEP Package', NULL, 0, 1),
('Metropolis Tower', 'Commercial', 'Business Bay, Dubai', '2023', 'Full MEP Package',
 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80', 1, 2),
('Marina Residences', 'Residential', 'Dubai Marina', '2022', 'HVAC & Plumbing',
 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1600&q=80', 1, 3),
('Jebel Ali Substation', 'Industrial', 'Jebel Ali Free Zone', '2023', '132kV Transmission',
 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1600&q=80', 1, 4),
('Jumeirah Villas', 'Residential', 'Jumeirah, Dubai', '2021', 'Landscaping & Pools',
 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1600&q=80', 1, 5),
('Downtown Corporate Fit Out', 'Interiors', 'Downtown Dubai', '2024', 'Turnkey Interiors',
 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1600&q=80', 0, 6),
('Hospitality LPG Network', 'Industrial', 'Deira, Dubai', '2022', 'Centralised LPG',
 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80', 0, 7);
