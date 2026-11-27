import { query } from "./db";
import type {
  Division,
  Game,
  League,
  Page,
  Season,
  Staff,
  StandingRow,
  Tournament,
} from "./types";

// ---------- Seasons & divisions ----------

export async function getCurrentSeason() {
  const rows = await query<Season>("SELECT * FROM seasons WHERE is_current = 1 LIMIT 1");
  return rows[0] ?? null;
}

export function getDivisions() {
  return query<Division>("SELECT * FROM divisions ORDER BY sort_order, name");
}

export async function getDivision(slug: string) {
  const rows = await query<Division>("SELECT * FROM divisions WHERE slug = ?", [slug]);
  return rows[0] ?? null;
}

// ---------- Leagues ----------

// `id` is the league_seasons id (this league in the current season): standings,
// games and registrations all hang off it. `league_id` is the league itself.
const LEAGUE_SELECT = `
  SELECT ls.id, ls.league_id, ls.season_id, ls.fee_cents, ls.max_teams,
         l.division_id, l.name, l.slug, l.format, l.day_of_week, l.tier,
         d.slug AS division_slug, d.name AS division_name,
         s.name AS season_name, v.name AS venue_name
  FROM league_seasons ls
  JOIN leagues l   ON l.id = ls.league_id
  JOIN divisions d ON d.id = l.division_id
  JOIN seasons s   ON s.id = ls.season_id AND s.is_current = 1
  LEFT JOIN venues v ON v.id = ls.venue_id
  WHERE l.is_active = 1`;

const LEAGUE_ORDER = `
  ORDER BY d.sort_order,
    FIELD(l.day_of_week,'Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'),
    l.name`;

/** Active leagues in the current season, optionally for one division. */
export function getLeagues(divisionId?: number) {
  if (divisionId) {
    return query<League>(`${LEAGUE_SELECT} AND l.division_id = ? ${LEAGUE_ORDER}`, [divisionId]);
  }
  return query<League>(`${LEAGUE_SELECT} ${LEAGUE_ORDER}`);
}

export async function getLeague(divisionSlug: string, leagueSlug: string) {
  const rows = await query<League>(`${LEAGUE_SELECT} AND d.slug = ? AND l.slug = ?`, [
    divisionSlug,
    leagueSlug,
  ]);
  return rows[0] ?? null;
}

// ---------- Standings & games ----------

export function getStandings(leagueSeasonId: number) {
  return query<StandingRow>(
    `SELECT team_id, team_name, gp, w, d, l, gf, ga, gd, pts
     FROM standings WHERE league_season_id = ?
     ORDER BY pts DESC, gd DESC, gf DESC, team_name`,
    [leagueSeasonId],
  );
}

const GAME_SELECT = `
  SELECT g.id, g.starts_at, ht.name AS home_team, awt.name AS away_team,
         g.home_score, g.away_score, g.status, v.name AS venue_name,
         l.name AS league_name, l.slug AS league_slug, d.slug AS division_slug
  FROM games g
  JOIN teams ht    ON ht.id = g.home_team_id
  JOIN teams awt   ON awt.id = g.away_team_id
  JOIN league_seasons ls ON ls.id = ht.league_season_id
  JOIN leagues l   ON l.id = ls.league_id
  JOIN divisions d ON d.id = l.division_id
  LEFT JOIN venues v ON v.id = g.venue_id`;

export function getLeagueGames(leagueSeasonId: number) {
  return query<Game>(`${GAME_SELECT} WHERE ht.league_season_id = ? ORDER BY g.starts_at`, [
    leagueSeasonId,
  ]);
}

/** Games in the next `days` days, across all leagues. */
export function getUpcomingGames(days = 7, limit = 10) {
  return query<Game>(
    `${GAME_SELECT}
     WHERE g.status = 'scheduled' AND g.starts_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL ? DAY)
     ORDER BY g.starts_at LIMIT ?`,
    [days, limit],
  );
}

/** Games already played (last 3 weeks) that don't have a score yet. */
export function getGamesNeedingScores() {
  return query<Game>(
    `${GAME_SELECT}
     WHERE g.status = 'scheduled'
       AND g.starts_at BETWEEN DATE_SUB(NOW(), INTERVAL 21 DAY) AND NOW()
     ORDER BY d.sort_order, l.name, g.starts_at`,
  );
}

// ---------- Content ----------

export async function getPage(slug: string) {
  const rows = await query<Page>("SELECT * FROM pages WHERE slug = ?", [slug]);
  return rows[0] ?? null;
}

export function getPagesByCategory(category: Page["category"]) {
  return query<Page>("SELECT * FROM pages WHERE category = ? ORDER BY sort_order, title", [
    category,
  ]);
}

/** Pages that sit in a division's menu, e.g. the women's OSL team. */
export function getDivisionPages() {
  return query<Page>("SELECT * FROM pages WHERE category = 'division' ORDER BY sort_order, title");
}

export async function getDivisionPage(divisionSlug: string, slug: string) {
  const rows = await query<Page>(
    `SELECT p.* FROM pages p JOIN divisions d ON d.id = p.division_id
     WHERE p.category = 'division' AND d.slug = ? AND p.slug = ?`,
    [divisionSlug, slug],
  );
  return rows[0] ?? null;
}

export function getStaff() {
  return query<Staff>("SELECT * FROM staff ORDER BY sort_order, name");
}

export function getTournaments() {
  return query<Tournament>(
    `SELECT t.*, v.name AS venue_name
     FROM tournaments t LEFT JOIN venues v ON v.id = t.venue_id
     WHERE t.is_published = 1
     ORDER BY t.starts_on IS NULL, t.starts_on`,
  );
}
