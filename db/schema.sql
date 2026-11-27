-- Grand River Soccer Club — database schema (MySQL 8+)
-- Run: mysql -u root -p < db/schema.sql

CREATE DATABASE IF NOT EXISTS grand_river_soccer
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE grand_river_soccer;

-- Drop in reverse dependency order so the script can be re-run
DROP VIEW IF EXISTS standings;
DROP VIEW IF EXISTS team_game_results;
DROP TABLE IF EXISTS contact_messages, discipline_records, score_submissions, games,
  registrations, team_players, players, teams, leagues, tournaments, venues,
  divisions, seasons, staff, pages, admins;

-- ---------------------------------------------------------------------------
-- Core league structure
-- ---------------------------------------------------------------------------

CREATE TABLE seasons (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name              VARCHAR(100) NOT NULL,          -- e.g. "Winter 2027"
  slug              VARCHAR(100) NOT NULL UNIQUE,
  starts_on         DATE NULL,
  ends_on           DATE NULL,
  is_current        BOOLEAN NOT NULL DEFAULT FALSE,
  registration_open BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;

CREATE TABLE divisions (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,                 -- Women's / Men's / Co-Ed
  slug        VARCHAR(50) NOT NULL UNIQUE,
  description TEXT NULL,
  sort_order  INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE venues (
  id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name    VARCHAR(150) NOT NULL,
  address VARCHAR(255) NULL,
  map_url VARCHAR(500) NULL
) ENGINE=InnoDB;

-- A league = one division + format + night + tier within a season
-- e.g. Men's / 7v7 / Tuesday / Premier Division / Winter 2027
CREATE TABLE leagues (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  season_id   INT UNSIGNED NOT NULL,
  division_id INT UNSIGNED NOT NULL,
  venue_id    INT UNSIGNED NULL,
  name        VARCHAR(150) NOT NULL,
  slug        VARCHAR(150) NOT NULL,
  format      ENUM('5v5','7v7','11v11') NOT NULL,
  day_of_week ENUM('Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NULL,
  tier        VARCHAR(50) NULL,                     -- Premier, 1st Division, Division A...
  fee_cents   INT UNSIGNED NULL,                    -- team fee in cents
  max_teams   INT UNSIGNED NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY uq_league_season_slug (season_id, division_id, slug),
  FOREIGN KEY (season_id)   REFERENCES seasons(id),
  FOREIGN KEY (division_id) REFERENCES divisions(id),
  FOREIGN KEY (venue_id)    REFERENCES venues(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Teams & players
-- ---------------------------------------------------------------------------

CREATE TABLE teams (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  league_id     INT UNSIGNED NOT NULL,
  name          VARCHAR(100) NOT NULL,
  captain_name  VARCHAR(100) NULL,
  captain_email VARCHAR(255) NULL,
  captain_phone VARCHAR(30) NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_team_league_name (league_id, name),
  FOREIGN KEY (league_id) REFERENCES leagues(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE players (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(60) NOT NULL,
  last_name  VARCHAR(60) NOT NULL,
  email      VARCHAR(255) NOT NULL UNIQUE,
  phone      VARCHAR(30) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE team_players (
  team_id   INT UNSIGNED NOT NULL,
  player_id INT UNSIGNED NOT NULL,
  role      ENUM('captain','player') NOT NULL DEFAULT 'player',
  PRIMARY KEY (team_id, player_id),
  FOREIGN KEY (team_id)   REFERENCES teams(id)   ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Games, scores, discipline
-- ---------------------------------------------------------------------------

CREATE TABLE games (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  league_id    INT UNSIGNED NOT NULL,
  home_team_id INT UNSIGNED NOT NULL,
  away_team_id INT UNSIGNED NOT NULL,
  venue_id     INT UNSIGNED NULL,
  starts_at    DATETIME NOT NULL,
  home_score   TINYINT UNSIGNED NULL,
  away_score   TINYINT UNSIGNED NULL,
  status       ENUM('scheduled','final','cancelled') NOT NULL DEFAULT 'scheduled',
  INDEX idx_games_league_time (league_id, starts_at),
  FOREIGN KEY (league_id)    REFERENCES leagues(id) ON DELETE CASCADE,
  FOREIGN KEY (home_team_id) REFERENCES teams(id),
  FOREIGN KEY (away_team_id) REFERENCES teams(id),
  FOREIGN KEY (venue_id)     REFERENCES venues(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Scores sent in by teams. An admin approves them, which copies the score
-- onto the game and marks it final. Only final games count in standings.
CREATE TABLE score_submissions (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id            INT UNSIGNED NOT NULL,
  home_score         TINYINT UNSIGNED NOT NULL,
  away_score         TINYINT UNSIGNED NOT NULL,
  submitted_by_name  VARCHAR(100) NOT NULL,
  submitted_by_email VARCHAR(255) NOT NULL,
  notes              TEXT NULL,
  status             ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at        TIMESTAMP NULL,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE discipline_records (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  player_id       INT UNSIGNED NULL,
  team_id         INT UNSIGNED NULL,
  game_id         INT UNSIGNED NULL,
  card            ENUM('yellow','blue','red') NULL,
  games_suspended TINYINT UNSIGNED NOT NULL DEFAULT 0,
  notes           TEXT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE SET NULL,
  FOREIGN KEY (team_id)   REFERENCES teams(id)   ON DELETE SET NULL,
  FOREIGN KEY (game_id)   REFERENCES games(id)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Registration
-- ---------------------------------------------------------------------------

CREATE TABLE registrations (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  league_id          INT UNSIGNED NOT NULL,
  type               ENUM('team','individual') NOT NULL,
  team_name          VARCHAR(100) NULL,
  contact_name       VARCHAR(100) NOT NULL,
  contact_email      VARCHAR(255) NOT NULL,
  contact_phone      VARCHAR(30) NULL,
  notes              TEXT NULL,
  waiver_accepted_at TIMESTAMP NULL,
  status             ENUM('pending','paid','confirmed','waitlist','cancelled') NOT NULL DEFAULT 'pending',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (league_id) REFERENCES leagues(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Site content
-- ---------------------------------------------------------------------------

CREATE TABLE tournaments (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name             VARCHAR(150) NOT NULL,
  slug             VARCHAR(150) NOT NULL UNIQUE,
  starts_on        DATE NULL,
  ends_on          DATE NULL,
  venue_id         INT UNSIGNED NULL,
  description      TEXT NULL,
  registration_url VARCHAR(500) NULL,
  is_published     BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Meet the Team
CREATE TABLE staff (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  role       VARCHAR(100) NOT NULL,
  bio        TEXT NULL,
  email      VARCHAR(255) NULL,
  photo_url  VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- Editable text pages: mission, rules, policies, FAQ...
-- Body format: blank line between paragraphs, "## " for headings, "- " for list items.
CREATE TABLE pages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug       VARCHAR(100) NOT NULL UNIQUE,
  title      VARCHAR(150) NOT NULL,
  body       MEDIUMTEXT NOT NULL,
  category   ENUM('about','policy','rules','general') NOT NULL DEFAULT 'general',
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE contact_messages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- League staff who can log in to manage the site (admin area comes next)
CREATE TABLE admins (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Standings: calculated automatically from final games (3 pts win, 1 draw)
-- ---------------------------------------------------------------------------

CREATE VIEW team_game_results AS
  SELECT league_id, home_team_id AS team_id, home_score AS gf, away_score AS ga
  FROM games WHERE status = 'final'
  UNION ALL
  SELECT league_id, away_team_id AS team_id, away_score AS gf, home_score AS ga
  FROM games WHERE status = 'final';

CREATE VIEW standings AS
  SELECT
    t.league_id,
    t.id   AS team_id,
    t.name AS team_name,
    COUNT(r.team_id)                                   AS gp,
    COALESCE(SUM(r.gf > r.ga), 0)                      AS w,
    COALESCE(SUM(r.gf = r.ga), 0)                      AS d,
    COALESCE(SUM(r.gf < r.ga), 0)                      AS l,
    COALESCE(SUM(r.gf), 0)                             AS gf,
    COALESCE(SUM(r.ga), 0)                             AS ga,
    COALESCE(SUM(r.gf), 0) - COALESCE(SUM(r.ga), 0)    AS gd,
    COALESCE(SUM(3 * (r.gf > r.ga) + (r.gf = r.ga)), 0) AS pts
  FROM teams t
  LEFT JOIN team_game_results r
    ON r.team_id = t.id AND r.league_id = t.league_id
  GROUP BY t.league_id, t.id, t.name;
