"""Generates db/demo.sql: fictional demo data for pitching the Grand River Soccer site.

`npm run db:demo` runs this and loads the result, so the dates are always
relative to today. Times are worked out in league time (America/Toronto,
daylight saving included) and written in UTC, which is how the site stores them.
"""
import random
import secrets
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

LEAGUE_TZ = ZoneInfo("America/Toronto")
NOW = datetime.now(LEAGUE_TZ)
TODAY = NOW.date()

def utc(day, hour, minute=0):
    """League-time wall clock on `day` -> UTC 'YYYY-MM-DD HH:MM:SS' for a DATETIME column."""
    local = datetime.combine(day, time(hour, minute), LEAGUE_TZ)
    return local.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S"), local <= NOW

def mysql_dow(d):
    """MySQL DAYOFWEEK numbering: 1 = Sunday ... 7 = Saturday."""
    return (d.weekday() + 1) % 7 + 1

random.seed(2027)

# ---------------------------------------------------------------- reference data
# (league_season_id, division, format, mysql DAYOFWEEK 1=Sun, n_teams, venue_id, fee_cents)
LEAGUES = [
    (1, "W", "5v5", 1, 6, 2, 85000),   # Women's 5v5 (no night set) -> shown on Sundays
    (2, "W", "7v7", 4, 6, 1, 115000),  # Women's 7v7 -> Wednesdays
    (3, "M", "5v5", 1, 8, 2, 85000),
    (4, "M", "5v5", 1, 6, 2, 85000),
    (5, "M", "7v7", 2, 8, 1, 115000),
    (6, "M", "7v7", 3, 8, 1, 125000),
    (7, "M", "7v7", 4, 8, 1, 115000),
    (8, "M", "7v7", 5, 6, 1, 115000),
    (9, "C", "5v5", 1, 6, 2, 85000),
    (10, "C", "5v5", 2, 6, 2, 85000),
    (11, "C", "7v7", 3, 8, 1, 115000),
    (12, "C", "7v7", 4, 8, 1, 115000),
]

TEAM_NAMES = """Net Ninjas|The Offsiders|Real Mild|Inter Nos|Dynamo Kickers|Sunday League Legends|
Ball Hogs|The Nutmeggers|Toe Pokes FC|Shin Pad Society|Goal Diggers|Pitch Perfect FC|
Hot Shots|Cross Bar Crew|The Wanderers|Corner Flags|Kick Start FC|Lucky Strikers|
Thunder FC|Grass Kickers|Red Card Rebels|Half Time Heroes|The Dribblers|Pitch Please|
Kickin' Chickens|Victory Lap FC|Turf Burn|Duck Hunters FC|Boot Room|Golden Boots|
Riverside United|Northside FC|Eastwood Athletic|West End Wolves|Bridgeport Bandits|
Heritage Park FC|Lakeside Lions|Victoria Park Rangers|Midtown Mavericks|Old Town Hotspur|
Falcons FC|Hurricanes|The Underdogs|Atletico Average|Borussia Teeth|Expected Goals|
Free Kick Club|Last Minute FC|Extra Time|The Volleys|Header Hunters|Clean Sheets|
Stoppage Time|Route One|Park the Bus|Tiki Taka Town|False Nines|The Back Four|
Two Left Feet|Sloppy Seconds Half|Top Bins|Yard Sale FC|Sweeper Keepers|Pressing Matters|
Gegenpress Gang|Through Ball FC|Wing Backs|Late Tacklers|Box to Box|Overlap FC|
Benchwarmers|The Penalty Box|Own Goal Kings|Golden Goals|Dutch Total|Sunday Scaries|
Monday Blues FC|Taco Tuesday FC|Hump Day United|Thirsty Thursday|The Regulars|Night Owls FC|Grand Prix FC|Snow Day United|Dome Sweet Dome|Indoor Kids|Fourth Official|Water Break FC|Shin Splints|Hat Trick Heroes""".replace("\n", "").split("|")
TEAM_NAMES = [t.strip() for t in TEAM_NAMES if t.strip() and t.strip() != "Sloppy Seconds Half"]
random.shuffle(TEAM_NAMES)

WOMEN = "Emma Olivia Ava Sophia Mia Chloe Grace Hannah Leah Sarah Jessica Megan Rachel Lauren Emily Natalie Priya Aisha Mei Sofia Isabella Zoe Nadia Amira Kayla Brooke Taylor Jordan Morgan Alexis Simran Fatima Lina Hana Daniela Camila Julia Erin Kate Ella".split()
MEN = "Liam Noah Ethan Lucas Mason Logan Owen Jacob Ryan Daniel Matthew Tyler Nathan Adam Marcus Omar Ali Raj Arjun Mateo Diego Luca Marco Kevin Jason Brandon Eric Chris Josh Kyle Andre Hamza Yusuf Wei Jun Tomas Pavel Nikola Sean Patrick".split()
LAST = "Smith Brown Tremblay Martin Roy Wilson Macdonald Gagnon Johnson Taylor Campbell Anderson Leblanc Lee Clark Thompson White Singh Patel Nguyen Chen Wong Kim Ali Khan Rossi Silva Santos Garcia Lopez Kowalski Novak Murphy Kelly Walsh Fraser Reid Stewart Scott Morrison Young Hall Allen King Wright Hill Green Baker Adams Nelson Carter Mitchell Phillips Evans Turner Torres Parker Collins Edwards Stewart Morris Sanchez Rogers Cook Morgan Bell Murphy Bailey Cooper Richardson Cox Howard Ward Peterson Gray James Watson Brooks Kelly Sanders Price Bennett Wood Barnes Ross Henderson Coleman Jenkins Perry Powell Long Patterson Hughes Flores Washington Butler Simmons Foster Bryant".split()

def q(s):
    return "NULL" if s is None else "'" + str(s).replace("\\", "\\\\").replace("'", "''") + "'"

out = []
w = out.append

w("""-- =============================================================================
-- DEMO DATA for pitching the site. FICTIONAL teams, people, results and payments.
-- Run AFTER schema.sql and seed.sql:   npm run db:demo
--
-- !! Do not run this on the live site: it DELETES all teams, players, games,
-- !! registrations, payments, discipline, staff, tournaments and messages.
--
-- Dates are relative to the day you run it: the current season is turned into
-- one that is halfway through (6 weeks played, 6 to go), with registration open.
-- Re-run it the day before a demo so "this week's games" is up to date.
-- Generated by a script; edit the generator rather than this file by hand.
-- =============================================================================

USE grand_river_soccer;
SET time_zone = '+00:00';  -- times are stored in UTC

SET FOREIGN_KEY_CHECKS = 0;
DELETE FROM payments;
DELETE FROM registration_placements;
DELETE FROM registrations;
DELETE FROM discipline_records;
DELETE FROM score_submissions;
DELETE FROM games;
DELETE FROM team_players;
DELETE FROM players;
DELETE FROM teams;
DELETE FROM staff;
DELETE FROM tournaments;
DELETE FROM contact_messages;
DELETE FROM venues;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------- season
-- Named after the current quarter, e.g. "Fall 2026"
UPDATE seasons SET
  name = '{SEASON}', slug = '{SEASON_SLUG}',
  starts_on = '{SEASON_START}', ends_on = '{SEASON_END}',
  is_current = TRUE,
  registration_open = TRUE
WHERE id = 1;

-- ---------------------------------------------------------------- venues
INSERT INTO venues (id, name, address, map_url) VALUES
  (1, 'Riverside Indoor Dome (demo)', '100 Example Rd, Kitchener, ON', NULL),
  (2, 'Eastside Sports Centre (demo)', '200 Sample St, Waterloo, ON', NULL);
""")

SEASON = f"{['Winter', 'Spring', 'Summer', 'Fall'][(TODAY.month - 1) // 3]} {TODAY.year}"
out[0] = (out[0].replace("{SEASON}", SEASON).replace("{SEASON_SLUG}", SEASON.lower().replace(" ", "-"))
          .replace("{SEASON_START}", str(TODAY - timedelta(weeks=6))).replace("{SEASON_END}", str(TODAY + timedelta(weeks=6))))

w("-- ---------------------------------------------------------------- fees, venues, capacity")
for ls, div, fmt, dow, n, venue, fee in LEAGUES:
    w(f"UPDATE league_seasons SET venue_id = {venue}, fee_cents = {fee}, max_teams = {n + 2} WHERE id = {ls};")

# ---------------------------------------------------------------- teams & players
teams = {}       # ls -> list of (team_id, name, strength)
rosters = {}     # team_id -> list of player_ids (captain first)
players = []     # (id, first, last, email, phone)
team_rows = []
tp_rows = []
used_emails = set()
tid = 0
pid = 0
name_iter = iter(TEAM_NAMES)

def make_player(div):
    global pid
    pool = WOMEN if div == "W" else MEN if div == "M" else random.choice([WOMEN, MEN])
    first, last = random.choice(pool), random.choice(LAST)
    base = f"{first}.{last}".lower()
    email, k = f"{base}@example.com", 1
    while email in used_emails:
        k += 1
        email = f"{base}{k}@example.com"
    used_emails.add(email)
    pid += 1
    phone = f"519-555-{random.randint(100, 199):04d}"
    players.append((pid, first, last, email, phone))
    return pid

for ls, div, fmt, dow, n, venue, fee in LEAGUES:
    teams[ls] = []
    size = 8 if fmt == "5v5" else 11
    for _ in range(n):
        tid += 1
        name = next(name_iter)
        strength = random.uniform(0.6, 1.6)
        teams[ls].append((tid, name, strength))
        team_rows.append(f"({tid}, {ls}, {q(name)})")
        roster = [make_player(div) for _ in range(size)]
        rosters[tid] = roster
        for i, p in enumerate(roster):
            tp_rows.append(f"({tid}, {p}, '{'captain' if i == 0 else 'player'}')")

w("\n-- ---------------------------------------------------------------- teams")
w("INSERT INTO teams (id, league_season_id, name) VALUES\n  " + ",\n  ".join(team_rows) + ";")

w("\n-- ---------------------------------------------------------------- players (all @example.com)")
for i in range(0, len(players), 100):
    chunk = players[i:i + 100]
    w("INSERT INTO players (id, first_name, last_name, email, phone) VALUES\n  " +
      ",\n  ".join(f"({p}, {q(f)}, {q(l)}, {q(e)}, {q(ph)})" for p, f, l, e, ph in chunk) + ";")
w("\nINSERT INTO team_players (team_id, player_id, role) VALUES\n  " + ",\n  ".join(tp_rows) + ";")

# ---------------------------------------------------------------- schedule
def round_robin(ids):
    ids = ids[:]
    rounds = []
    for r in range(len(ids) - 1):
        pairs = [(ids[i], ids[-1 - i]) for i in range(len(ids) // 2)]
        if r % 2:
            pairs = [(b, a) for a, b in pairs]
        rounds.append(pairs)
        ids = [ids[0]] + [ids[-1]] + ids[1:-1]
    return rounds

def goals(att, dfn, fmt):
    lam = (2.4 if fmt == "5v5" else 2.0) * att / dfn
    # Poisson via Knuth
    import math
    L, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= random.random()
        if p <= L:
            return min(k, 12)
        k += 1

game_rows = []
gid = 0
league_games = {}  # ls -> list of (gid, home, away, week)
for ls, div, fmt, dow, n, venue, fee in LEAGUES:
    ts = teams[ls]
    ids = [t[0] for t in ts]
    strength = {t[0]: t[2] for t in ts}
    rounds = round_robin(ids)
    league_games[ls] = []
    for wi, week in enumerate(range(-6, 6)):
        pairs = rounds[wi % len(rounds)]
        if wi >= len(rounds):
            pairs = [(b, a) for a, b in pairs]
        for slot, (h, a) in enumerate(pairs):
            gid += 1
            hour = 19 + slot if fmt == "7v7" else 18 + slot
            minute = 0 if fmt == "7v7" else (30 if slot % 2 else 0)
            hs, as_ = goals(strength[h], strength[a], fmt), goals(strength[a], strength[h], fmt)
            # the league's night in week `week`, counted from this week
            day = TODAY + timedelta(days=week * 7 + (dow - mysql_dow(TODAY)) % 7)
            when, played = utc(day, hour, minute)
            game_rows.append((gid, h, a, venue, when, hs, as_, played))
            league_games[ls].append((gid, h, a, week))

w("""
-- ---------------------------------------------------------------- games
-- 12 weekly rounds per league: 6 before this week, 6 after. Games that have
-- already started are final with a score. Times are UTC.""")
def game_values(g, h, a, v, when, hs, as_, played):
    if played:
        return f"({g}, {h}, {a}, {v}, '{when}', {hs}, {as_}, 'final')"
    return f"({g}, {h}, {a}, {v}, '{when}', NULL, NULL, 'scheduled')"
for i in range(0, len(game_rows), 60):
    chunk = game_rows[i:i + 60]
    w("INSERT INTO games (id, home_team_id, away_team_id, venue_id, starts_at, home_score, away_score, status) VALUES\n  " +
      ",\n  ".join(game_values(*row) for row in chunk) + ";")

w("""
-- One game cancelled (venue issue) in the latest round
UPDATE games g JOIN (
  SELECT g2.id FROM games g2 JOIN teams t ON t.id = g2.home_team_id
  WHERE t.league_season_id = 4 AND g2.status = 'final' ORDER BY g2.starts_at DESC LIMIT 1
) z ON z.id = g.id
SET g.status = 'cancelled', g.home_score = NULL, g.away_score = NULL;
""")

# ---------------------------------------------------------------- pending scores
w("-- ---------------------------------------------------------------- scores waiting for an admin")
w("-- The most recent game in some leagues has no score yet; captains have sent some in.")
team_name = {t[0]: t[1] for ts in teams.values() for t in ts}
captain = {t: r[0] for t, r in rosters.items()}
pinfo = {p[0]: p for p in players}
for ls, with_submission in [(6, True), (11, True), (5, True), (2, False), (9, False)]:
    w(f"""UPDATE games g JOIN (
  SELECT g2.id FROM games g2 JOIN teams t ON t.id = g2.home_team_id
  WHERE t.league_season_id = {ls} AND g2.status = 'final' ORDER BY g2.starts_at DESC LIMIT 1
) z ON z.id = g.id
SET g.status = 'scheduled', g.home_score = NULL, g.away_score = NULL;""")
    if with_submission:
        w(f"""INSERT INTO score_submissions (game_id, home_score, away_score, submitted_by_name, submitted_by_email, notes, created_at)
SELECT g.id, {random.randint(0, 5)}, {random.randint(0, 5)}, CONCAT(p.first_name, ' ', p.last_name), p.email,
       {q(random.choice([None, 'Good game, thanks!', 'Other team only had 6 players for the first half.']))},
       DATE_ADD(g.starts_at, INTERVAL 2 HOUR)
FROM games g JOIN teams t ON t.id = g.home_team_id
JOIN team_players tp ON tp.team_id = g.home_team_id AND tp.role = 'captain'
JOIN players p ON p.id = tp.player_id
WHERE t.league_season_id = {ls} AND g.status = 'scheduled' AND g.starts_at < NOW()
ORDER BY g.starts_at DESC LIMIT 1;""")

# ---------------------------------------------------------------- registrations & payments
w("\n-- ---------------------------------------------------------------- registrations & payments")
w("-- Every team was registered and placed by an admin (so 'confirmed'); about 80% have paid.")
reg_rows, place_rows, pay_rows = [], [], []
rid = 0
for ls, div, fmt, dow, n, venue, fee in LEAGUES:
    for team_id, name, _ in teams[ls]:
        rid += 1
        cap = pinfo[captain[team_id]]
        paid = random.random() < 0.8
        # Placing a team confirms it, paid or not. Whether it has paid comes from the
        # payments table; leaving these 'pending' would count them as new sign-ups
        # on the admin dashboard.
        status = "confirmed"
        token = secrets.token_hex(16)
        days_ago = random.randint(50, 80)
        reg_rows.append(f"({rid}, {ls}, 'team', {q(name)}, {q(cap[1] + ' ' + cap[2])}, {q(cap[3])}, {q(cap[4])}, "
                        f"DATE_SUB(NOW(), INTERVAL {days_ago} DAY), '{status}', '{token}', DATE_SUB(NOW(), INTERVAL {days_ago} DAY))")
        place_rows.append(f"({rid}, {team_id}, DATE_SUB(NOW(), INTERVAL {days_ago - 2} DAY))")
        if paid:
            note = random.choice(["e-Transfer", "e-Transfer", "Cash at field", "Cheque"])
            pay_rows.append(f"({rid}, 'offline', {fee}, 'paid', DATE_SUB(NOW(), INTERVAL {days_ago - 3} DAY), {q(note)})")

# New registrations still waiting on an admin (late sign-ups / next season interest)
extra = [
    (6, "team", "Grand Slam FC", "waitlist"),
    (11, "team", "Boots & Brews", "pending"),
    (3, "team", "Five Alive", "pending"),
    (2, "individual", None, "pending"),
    (12, "individual", None, "pending"),
    (7, "individual", None, "pending"),
]
for ls, typ, tname, status in extra:
    rid += 1
    div = next(l[1] for l in LEAGUES if l[0] == ls)
    pool = WOMEN if div == "W" else MEN if div == "M" else WOMEN + MEN
    first, last = random.choice(pool), random.choice(LAST)
    email = f"{first}.{last}.new@example.com".lower()
    token = f"'{secrets.token_hex(16)}'" if typ == "team" else "NULL"
    ago = random.randint(1, 4)
    reg_rows.append(f"({rid}, {ls}, '{typ}', {q(tname)}, {q(first + ' ' + last)}, {q(email)}, '519-555-0{random.randint(100,199)}', "
                    f"DATE_SUB(NOW(), INTERVAL {ago} DAY), '{status}', {token}, DATE_SUB(NOW(), INTERVAL {ago} DAY))")

w("INSERT INTO registrations (id, league_season_id, type, team_name, contact_name, contact_email, contact_phone, waiver_accepted_at, status, pay_token, created_at) VALUES\n  "
  + ",\n  ".join(reg_rows).replace("'NULL'", "NULL") + ";")
w("INSERT INTO registration_placements (registration_id, team_id, placed_at) VALUES\n  " + ",\n  ".join(place_rows) + ";")
w("INSERT INTO payments (registration_id, method, amount_cents, status, paid_at, note) VALUES\n  " + ",\n  ".join(pay_rows) + ";")

# ---------------------------------------------------------------- discipline
w("\n-- ---------------------------------------------------------------- discipline")
disc = []
for ls, card, susp, note in [(6, "red", 2, "Serious foul play (DBR)."), (5, "yellow", 0, "Dissent."),
                             (11, "blue", 0, "Unsporting behaviour, 2-minute penalty."),
                             (3, "red", 1, "Second caution."), (7, "yellow", 0, "Persistent fouling.")]:
    gid_, h, a, week = random.choice([g for g in league_games[ls] if g[3] in (-5, -4, -3, -2)])
    player = random.choice(rosters[h][1:])
    disc.append(f"({player}, NULL, {gid_}, '{card}', {susp}, {q(note)})")
w("INSERT INTO discipline_records (player_id, team_id, game_id, card, games_suspended, notes) VALUES\n  " + ",\n  ".join(disc) + ";")

w("""
-- ---------------------------------------------------------------- staff (fictional: replace with the real board)
INSERT INTO staff (name, role, bio, email, sort_order) VALUES
  ('Jordan Ellis', 'President', 'Sample bio: has played in the league for over a decade and keeps the club running.', 'president@example.com', 1),
  ('Priya Raman', 'Women''s Division Convenor', 'Sample bio: runs the women''s 5v5 and 7v7 leagues.', 'womens@example.com', 2),
  ('Marco Bianchi', 'Men''s Division Convenor', 'Sample bio: schedules all six men''s leagues.', 'mens@example.com', 3),
  ('Sam Okafor', 'Co-Ed Convenor', 'Sample bio: looks after the co-ed leagues and new player placements.', 'coed@example.com', 4),
  ('Taylor Nguyen', 'Registrar & Treasurer', 'Sample bio: handles registrations and team fees.', 'registrar@example.com', 5);

-- ---------------------------------------------------------------- tournaments
INSERT INTO tournaments (name, slug, starts_on, ends_on, venue_id, description, registration_url, is_published) VALUES
  ('Spring Indoor Cup', 'spring-indoor-cup',
   '{T1_START}', '{T1_END}', 1,
   'Sample tournament: a two-day 7v7 tournament for men''s, women''s and co-ed teams.\\nGuaranteed 4 games per team, medals for the winners.',
   NULL, TRUE),
  ('Summer Kickoff 5v5', 'summer-kickoff-5v5',
   '{T2_START}', NULL, 2,
   'Sample tournament: one-day 5v5 tournament to start the summer season.', NULL, TRUE);

-- ---------------------------------------------------------------- contact messages
INSERT INTO contact_messages (name, email, message, created_at) VALUES
  ('Alex Fournier', 'alex.fournier@example.com', 'Hi, I just moved to the area. Is there still room for an individual player in a co-ed league?', DATE_SUB(NOW(), INTERVAL 1 DAY)),
  ('Chris Patel', 'chris.patel@example.com', 'Our team wants to move up to the Premier division next season. Who do we talk to?', DATE_SUB(NOW(), INTERVAL 3 DAY));
""")

out[-1] = (out[-1].replace("{T1_START}", str(TODAY + timedelta(weeks=10)))
           .replace("{T1_END}", str(TODAY + timedelta(weeks=10, days=1)))
           .replace("{T2_START}", str(TODAY + timedelta(weeks=22))))

import os
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "db", "demo.sql"), "w").write("\n".join(out) + "\n")
print("teams", tid, "players", pid, "games", gid, "registrations", rid)
