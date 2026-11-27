-- Starter data. Divisions and leagues match the current grandriversoccer.com menus.
-- Teams, games and page text are SAMPLE / PLACEHOLDER content: replace before launch.
-- Run: mysql -u root -p < db/seed.sql

USE grand_river_soccer;
SET time_zone = '+00:00';  -- times are stored in UTC

INSERT INTO seasons (id, name, slug, starts_on, ends_on, is_current, registration_open) VALUES
  (1, 'Winter 2027', 'winter-2027', '2027-01-04', '2027-03-28', TRUE, TRUE);

INSERT INTO divisions (id, name, slug, description, sort_order) VALUES
  (1, 'Women''s', 'womens', 'Indoor 5v5 and 7v7 leagues for women of all skill levels.', 1),
  (2, 'Men''s',   'mens',   'Indoor 5v5 and 7v7 leagues from recreational to Premier.', 2),
  (3, 'Co-Ed',    'coed',   'Mixed indoor leagues, 5v5 and 7v7, most nights of the week.', 3);

INSERT INTO leagues (id, division_id, name, slug, format, day_of_week, tier) VALUES
  -- Women's
  (1,  1, 'Women''s 5v5',             'womens-5v5',              '5v5', NULL,        NULL),
  (2,  1, 'Women''s 7v7',             'womens-7v7',              '7v7', NULL,        NULL),
  -- Men's
  (3,  2, '5v5 Sunday – Division A',  'sunday-5v5-division-a',   '5v5', 'Sunday',    'Division A'),
  (4,  2, '5v5 Sunday – Division B',  'sunday-5v5-division-b',   '5v5', 'Sunday',    'Division B'),
  (5,  2, 'Monday 7v7 2nd Division',  'monday-7v7-2nd-division', '7v7', 'Monday',    '2nd Division'),
  (6,  2, 'Tuesday 7v7 Premier',      'tuesday-7v7-premier',     '7v7', 'Tuesday',   'Premier'),
  (7,  2, 'Wednesday 7v7 1st Division','wednesday-7v7-1st-division','7v7','Wednesday','1st Division'),
  (8,  2, 'Thursday 7v7 3rd Division','thursday-7v7-3rd-division','7v7', 'Thursday',  '3rd Division'),
  -- Co-Ed
  (9,  3, 'Sunday 5v5 Co-Ed',         'sunday-5v5',              '5v5', 'Sunday',    NULL),
  (10, 3, 'Monday 5v5 Co-Ed',         'monday-5v5',              '5v5', 'Monday',    NULL),
  (11, 3, 'Tuesday 7v7 Co-Ed',        'tuesday-7v7',             '7v7', 'Tuesday',   NULL),
  (12, 3, 'Wednesday 7v7 Co-Ed',      'wednesday-7v7',           '7v7', 'Wednesday', NULL);

-- Every league runs in Winter 2027 (ids match the league ids to keep it simple)
INSERT INTO league_seasons (id, league_id, season_id) VALUES
  (1, 1, 1), (2, 2, 1), (3, 3, 1), (4, 4, 1), (5, 5, 1), (6, 6, 1),
  (7, 7, 1), (8, 8, 1), (9, 9, 1), (10, 10, 1), (11, 11, 1), (12, 12, 1);

-- SAMPLE teams + games in Men's Tuesday 7v7 Premier so standings & schedule have something to show.
-- Dates are relative to "now" so the demo always has past results and upcoming games.
-- Times are UTC: 01:00/02:00 UTC is 8pm/9pm in Toronto in winter (9pm/10pm in summer).
INSERT INTO teams (id, league_season_id, name) VALUES
  (1, 6, 'Sample FC'),
  (2, 6, 'Example United'),
  (3, 6, 'Demo Rovers'),
  (4, 6, 'Test City');

INSERT INTO games (home_team_id, away_team_id, starts_at, home_score, away_score, status) VALUES
  (1, 2, DATE_SUB(CURDATE(), INTERVAL 14 DAY) + INTERVAL 25 HOUR, 3, 1, 'final'),
  (3, 4, DATE_SUB(CURDATE(), INTERVAL 14 DAY) + INTERVAL 26 HOUR, 2, 2, 'final'),
  (1, 3, DATE_SUB(CURDATE(), INTERVAL 7 DAY)  + INTERVAL 25 HOUR, 0, 1, 'final'),
  (2, 4, DATE_SUB(CURDATE(), INTERVAL 7 DAY)  + INTERVAL 26 HOUR, 4, 2, 'final'),
  -- played but no score yet → shows up on "Submit Your Score"
  (1, 4, DATE_SUB(CURDATE(), INTERVAL 1 DAY)  + INTERVAL 25 HOUR, NULL, NULL, 'scheduled'),
  (2, 3, DATE_SUB(CURDATE(), INTERVAL 1 DAY)  + INTERVAL 26 HOUR, NULL, NULL, 'scheduled'),
  -- upcoming
  (4, 3, DATE_ADD(CURDATE(), INTERVAL 6 DAY)  + INTERVAL 25 HOUR, NULL, NULL, 'scheduled'),
  (2, 1, DATE_ADD(CURDATE(), INTERVAL 6 DAY)  + INTERVAL 26 HOUR, NULL, NULL, 'scheduled');

-- PLACEHOLDER page text — paste the league's real wording in here.
INSERT INTO pages (slug, title, category, sort_order, body) VALUES
  ('mission-values', 'Mission & Values', 'about', 1,
   'Grand River Soccer Club runs adult recreational and competitive soccer leagues in the Grand River area.\n\n## Our mission\n\nPlaceholder: the club''s mission statement goes here.\n\n## Our values\n\n- Fair play\n- Inclusion\n- Fun first'),
  ('contact', 'Contact Us', 'about', 3,
   'Placeholder: club email, phone number and mailing address go here.'),
  ('rules-womens', 'Women''s Indoor Rules', 'rules', 1,
   'Placeholder: paste the Women''s Indoor Rules here.'),
  ('rules-mens', 'Men''s Indoor League Rules', 'rules', 2,
   'Placeholder: paste the Men''s Indoor League Rules here.'),
  ('rules-coed', 'Co-Ed Indoor Rules', 'rules', 3,
   'Placeholder: paste the Co-Ed Indoor Rules here.'),
  ('discipline', 'Discipline', 'policy', 1,
   '## DBR Penalties\n\nPlaceholder.\n\n## DBH Penalties\n\nPlaceholder.'),
  ('social-media-policy', 'Social Media Policy', 'policy', 2, 'Placeholder.'),
  ('refund-policy', 'Refund Policy', 'policy', 3, 'Placeholder.'),
  ('privacy-policy', 'Privacy Policy', 'policy', 4, 'Placeholder.'),
  ('faq', 'F.A.Q', 'policy', 5, 'Placeholder: common questions and answers.'),
  ('waiver', 'Player Waiver', 'general', 1,
   'Placeholder: paste the full waiver text here. Players accept it as part of registration.');

-- Women's division menu: the OSL competitive team (from grandriversoccer.com/competitive-womens-soccer)
INSERT INTO pages (slug, title, category, division_id, image_url, sort_order, body) VALUES
  ('competitive-womens-soccer', 'OSL Competitive Team', 'division', 1, '/images/osl-competitive-team.jpg', 1,
   '## Competitive Women''s Soccer\n\nFor more information, email kitchenertfcwsoc@gmail.com');
