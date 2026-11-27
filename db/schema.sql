-- Grand River Soccer Club — database schema (MySQL 8+)
-- Run: mysql -u root -p < db/schema.sql

CREATE DATABASE IF NOT EXISTS grand_river_soccer
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE grand_river_soccer;

-- Drop in reverse dependency order so the script can be re-run
DROP VIEW IF EXISTS standings;
DROP VIEW IF EXISTS team_game_results;
DROP TABLE IF EXISTS login_attempts, admin_sessions, contact_messages, discipline_records, score_submissions, games,
  payments, registration_placements, registrations, team_players, players, teams, league_seasons, leagues, tournaments, venues,
  divisions, seasons, staff, pages, admins;

-- ---------------------------------------------------------------------------
-- Admin accounts: league staff who log in at /admin.
-- Create one with: npm run admin:create
-- ---------------------------------------------------------------------------

CREATE TABLE admins (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,              -- scrypt, see src/lib/password.ts
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- One row per logged-in browser. Only a SHA-256 of the cookie value is stored,
-- so a leaked copy of this table can't be used to log in.
CREATE TABLE admin_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  admin_id   INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_sessions_admin (admin_id),
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Failed logins, used to lock out password guessing (see src/lib/auth.ts).
-- Cleared for an email when it logs in successfully; old rows are pruned.
CREATE TABLE login_attempts (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email        VARCHAR(255) NOT NULL,
  ip           VARCHAR(45) NOT NULL,
  attempted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_attempts_email (email, attempted_at),
  INDEX idx_login_attempts_ip (ip, attempted_at)
) ENGINE=InnoDB;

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

-- A league = one division + format + night + tier. It is the same league every
-- season, e.g. Men's / 7v7 / Tuesday / Premier Division.
CREATE TABLE leagues (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  division_id INT UNSIGNED NOT NULL,
  name        VARCHAR(150) NOT NULL,
  slug        VARCHAR(150) NOT NULL,
  format      ENUM('5v5','7v7','11v11') NOT NULL,
  day_of_week ENUM('Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NULL,
  tier        VARCHAR(50) NULL,                     -- Premier, 1st Division, Division A...
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,        -- FALSE = league retired
  UNIQUE KEY uq_league_division_slug (division_id, slug),
  UNIQUE KEY uq_league_division_name (division_id, name),
  FOREIGN KEY (division_id) REFERENCES divisions(id)
) ENGINE=InnoDB;

-- One league running in one season (e.g. Tuesday 7v7 Premier, Winter 2027).
-- Anything that can change from season to season lives here, not on leagues.
-- Teams, registrations and (through teams) games belong to a league season.
CREATE TABLE league_seasons (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  league_id INT UNSIGNED NOT NULL,
  season_id INT UNSIGNED NOT NULL,
  venue_id  INT UNSIGNED NULL,
  fee_cents INT UNSIGNED NULL,                      -- team fee in cents
  max_teams INT UNSIGNED NULL,
  UNIQUE KEY uq_league_season (league_id, season_id),
  FOREIGN KEY (league_id) REFERENCES leagues(id) ON DELETE CASCADE,
  FOREIGN KEY (season_id) REFERENCES seasons(id),
  FOREIGN KEY (venue_id)  REFERENCES venues(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Teams & players
-- ---------------------------------------------------------------------------

-- A team plays in one league season. Its captain(s) are the team_players rows
-- with role = 'captain'; their contact details live on players.
CREATE TABLE teams (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  league_season_id INT UNSIGNED NOT NULL,
  name             VARCHAR(100) NOT NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_team_league_season_name (league_season_id, name),
  FOREIGN KEY (league_season_id) REFERENCES league_seasons(id) ON DELETE CASCADE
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

-- A game's league season comes from its teams (both teams must be in the same
-- one); it is not stored here, so it can never disagree with them.
CREATE TABLE games (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  home_team_id INT UNSIGNED NOT NULL,
  away_team_id INT UNSIGNED NOT NULL,
  venue_id     INT UNSIGNED NULL,
  starts_at    DATETIME NOT NULL,
  home_score   TINYINT UNSIGNED NULL,
  away_score   TINYINT UNSIGNED NULL,
  status       ENUM('scheduled','final','cancelled') NOT NULL DEFAULT 'scheduled',
  INDEX idx_games_time (starts_at),
  FOREIGN KEY (home_team_id) REFERENCES teams(id) ON DELETE CASCADE,
  FOREIGN KEY (away_team_id) REFERENCES teams(id) ON DELETE CASCADE,
  FOREIGN KEY (venue_id)     REFERENCES venues(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Both teams must be different and in the same league season. These are
-- triggers, not CHECKs, because MySQL doesn't allow a CHECK on a column whose
-- foreign key has ON DELETE CASCADE.
DELIMITER //
CREATE TRIGGER games_teams_bi BEFORE INSERT ON games FOR EACH ROW
BEGIN
  IF NEW.home_team_id = NEW.away_team_id
     OR (SELECT league_season_id FROM teams WHERE id = NEW.home_team_id)
        <> (SELECT league_season_id FROM teams WHERE id = NEW.away_team_id) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A game needs two different teams from the same league season';
  END IF;
END//
CREATE TRIGGER games_teams_bu BEFORE UPDATE ON games FOR EACH ROW
BEGIN
  IF NEW.home_team_id = NEW.away_team_id
     OR (SELECT league_season_id FROM teams WHERE id = NEW.home_team_id)
        <> (SELECT league_season_id FROM teams WHERE id = NEW.away_team_id) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A game needs two different teams from the same league season';
  END IF;
END//
DELIMITER ;

-- Scores sent in by teams. An admin approves one, which copies the score onto
-- the game and marks it final. Only final games count in standings.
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
  reviewed_by        INT UNSIGNED NULL,
  INDEX idx_score_submissions_status (status, created_at),
  FOREIGN KEY (game_id)     REFERENCES games(id)  ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- A record is against a player OR a whole team, never both: a player's team
-- for a game already follows from team_players and the game's two teams.
-- (MySQL won't allow ON DELETE SET NULL on columns used in a CHECK, so players
-- and teams with discipline history can't be deleted.)
CREATE TABLE discipline_records (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  player_id       INT UNSIGNED NULL,
  team_id         INT UNSIGNED NULL,
  game_id         INT UNSIGNED NULL,
  card            ENUM('yellow','blue','red') NULL,
  games_suspended TINYINT UNSIGNED NOT NULL DEFAULT 0,
  notes           TEXT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((player_id IS NULL) <> (team_id IS NULL)),
  FOREIGN KEY (player_id) REFERENCES players(id),
  FOREIGN KEY (team_id)   REFERENCES teams(id),
  FOREIGN KEY (game_id)   REFERENCES games(id)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Registration
-- ---------------------------------------------------------------------------

-- Form submissions (registrations, score submissions, contact messages) keep
-- the name/email exactly as typed on that form. They record what was sent,
-- not who the person is, so they don't depend on the players table.
CREATE TABLE registrations (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  league_season_id   INT UNSIGNED NOT NULL,
  type               ENUM('team','individual') NOT NULL,
  team_name          VARCHAR(100) NULL,
  contact_name       VARCHAR(100) NOT NULL,
  contact_email      VARCHAR(255) NOT NULL,
  contact_phone      VARCHAR(30) NULL,
  notes              TEXT NULL,
  waiver_accepted_at TIMESTAMP NULL,
  status             ENUM('pending','paid','confirmed','waitlist','cancelled') NOT NULL DEFAULT 'pending',
  -- Secret part of the team's pay link (/pay/<token>). Only team registrations
  -- pay online, so individuals have NULL.
  pay_token          CHAR(32) NULL UNIQUE,
  pay_link_sent_at   TIMESTAMP NULL,                  -- last time the pay link was emailed
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_registrations_status (status, created_at),
  FOREIGN KEY (league_season_id) REFERENCES league_seasons(id)
) ENGINE=InnoDB;

-- Which team an admin put a registration on (a new team for a team registration,
-- an existing one for an individual). Its own table, not a column on
-- registrations: the team already decides the league season, so storing both on
-- one row would repeat a fact and break BCNF.
CREATE TABLE registration_placements (
  registration_id INT UNSIGNED PRIMARY KEY,
  team_id         INT UNSIGNED NOT NULL,
  placed_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id)         REFERENCES teams(id)         ON DELETE CASCADE
) ENGINE=InnoDB;

-- Team fee payments: one row per Stripe Checkout attempt, plus payments staff
-- record by hand (e-Transfer, cash). A registration is paid when it has a row
-- with status 'paid'. amount_cents is what was actually charged: the league fee
-- can change later, so it's a fact about the payment, not a copy of the fee.
-- Stripe refunds are done in the Stripe dashboard; the webhook marks them here.
CREATE TABLE payments (
  id                       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id          INT UNSIGNED NOT NULL,
  method                   ENUM('stripe','offline') NOT NULL DEFAULT 'stripe',
  stripe_session_id        VARCHAR(255) NULL UNIQUE,
  stripe_payment_intent_id VARCHAR(255) NULL UNIQUE,
  amount_cents             INT UNSIGNED NOT NULL,
  currency                 CHAR(3) NOT NULL DEFAULT 'cad',
  status                   ENUM('open','paid','expired','refunded') NOT NULL DEFAULT 'open',
  created_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at                  TIMESTAMP NULL,
  recorded_by              INT UNSIGNED NULL,           -- admin who entered an offline payment
  note                     VARCHAR(255) NULL,           -- e.g. "e-Transfer ref 12345"
  CHECK ((method = 'stripe') = (stripe_session_id IS NOT NULL)),
  INDEX idx_payments_registration (registration_id, status),
  FOREIGN KEY (registration_id) REFERENCES registrations(id),
  FOREIGN KEY (recorded_by)     REFERENCES admins(id) ON DELETE SET NULL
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
-- category 'division' pages belong to one division: they appear in its menu and
-- live at /divisions/<division>/info/<slug> (e.g. the women's OSL team page).
CREATE TABLE pages (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  title       VARCHAR(150) NOT NULL,
  body        MEDIUMTEXT NOT NULL,
  category    ENUM('about','policy','rules','general','division') NOT NULL DEFAULT 'general',
  division_id INT UNSIGNED NULL,
  image_url   VARCHAR(500) NULL,                    -- optional photo shown above the text
  sort_order  INT NOT NULL DEFAULT 0,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CHECK ((category = 'division') = (division_id IS NOT NULL)),
  FOREIGN KEY (division_id) REFERENCES divisions(id)
) ENGINE=InnoDB;

CREATE TABLE contact_messages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------------
-- Standings: calculated automatically from final games (3 pts win, 1 draw)
-- ---------------------------------------------------------------------------

CREATE VIEW team_game_results AS
  SELECT home_team_id AS team_id, home_score AS gf, away_score AS ga
  FROM games WHERE status = 'final'
  UNION ALL
  SELECT away_team_id AS team_id, away_score AS gf, home_score AS ga
  FROM games WHERE status = 'final';

CREATE VIEW standings AS
  SELECT
    t.league_season_id,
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
    ON r.team_id = t.id
  GROUP BY t.league_season_id, t.id, t.name;
