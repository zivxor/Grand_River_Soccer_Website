import { query } from "./db";

// Reads for the admin area. Callers must have run requireAdmin() first.

export type PendingSubmission = {
  id: number;
  game_id: number;
  home_score: number;
  away_score: number;
  submitted_by_name: string;
  submitted_by_email: string;
  notes: string | null;
  created_at: Date;
  starts_at: Date;
  home_team: string;
  away_team: string;
  league_name: string;
  game_status: "scheduled" | "final" | "cancelled";
  game_home_score: number | null;
  game_away_score: number | null;
};

export function getPendingSubmissions() {
  return query<PendingSubmission>(
    `SELECT ss.id, ss.game_id, ss.home_score, ss.away_score, ss.submitted_by_name,
            ss.submitted_by_email, ss.notes, ss.created_at,
            g.starts_at, ht.name AS home_team, awt.name AS away_team, l.name AS league_name,
            g.status AS game_status, g.home_score AS game_home_score, g.away_score AS game_away_score
     FROM score_submissions ss
     JOIN games g     ON g.id = ss.game_id
     JOIN teams ht    ON ht.id = g.home_team_id
     JOIN teams awt   ON awt.id = g.away_team_id
     JOIN league_seasons ls ON ls.id = ht.league_season_id
     JOIN leagues l   ON l.id = ls.league_id
     WHERE ss.status = 'pending'
     ORDER BY g.starts_at, ss.game_id, ss.created_at`,
  );
}

export type ReviewedSubmission = {
  id: number;
  home_score: number;
  away_score: number;
  submitted_by_name: string;
  status: "approved" | "rejected";
  reviewed_at: Date | null;
  reviewer: string | null;
  home_team: string;
  away_team: string;
};

export function getRecentlyReviewed(limit = 15) {
  return query<ReviewedSubmission>(
    `SELECT ss.id, ss.home_score, ss.away_score, ss.submitted_by_name, ss.status, ss.reviewed_at,
            a.name AS reviewer, ht.name AS home_team, awt.name AS away_team
     FROM score_submissions ss
     JOIN games g   ON g.id = ss.game_id
     JOIN teams ht  ON ht.id = g.home_team_id
     JOIN teams awt ON awt.id = g.away_team_id
     LEFT JOIN admins a ON a.id = ss.reviewed_by
     WHERE ss.status <> 'pending'
     ORDER BY ss.reviewed_at DESC LIMIT ?`,
    [limit],
  );
}

export type AdminGame = {
  id: number;
  home_team_id: number;
  away_team_id: number;
  home_team: string;
  away_team: string;
  venue_id: number | null;
  venue_name: string | null;
  starts_at: Date;
  home_score: number | null;
  away_score: number | null;
  status: "scheduled" | "final" | "cancelled";
  league_season_id: number;
};

const ADMIN_GAME_SELECT = `
  SELECT g.id, g.home_team_id, g.away_team_id, ht.name AS home_team, awt.name AS away_team,
         g.venue_id, v.name AS venue_name, g.starts_at, g.home_score, g.away_score, g.status,
         ht.league_season_id
  FROM games g
  JOIN teams ht  ON ht.id = g.home_team_id
  JOIN teams awt ON awt.id = g.away_team_id
  LEFT JOIN venues v ON v.id = g.venue_id`;

export function getGamesForLeagueSeason(leagueSeasonId: number) {
  return query<AdminGame>(
    `${ADMIN_GAME_SELECT} WHERE ht.league_season_id = ? ORDER BY g.starts_at, g.id`,
    [leagueSeasonId],
  );
}

export async function getGame(id: number) {
  const rows = await query<AdminGame>(`${ADMIN_GAME_SELECT} WHERE g.id = ?`, [id]);
  return rows[0] ?? null;
}

export type AdminTeam = {
  id: number;
  league_season_id: number;
  name: string;
  players: number;
  games: number;
};

export function getTeamsForLeagueSeason(leagueSeasonId: number) {
  return query<AdminTeam>(
    `SELECT t.id, t.league_season_id, t.name,
            (SELECT COUNT(*) FROM team_players tp WHERE tp.team_id = t.id) AS players,
            (SELECT COUNT(*) FROM games g WHERE t.id IN (g.home_team_id, g.away_team_id)) AS games
     FROM teams t WHERE t.league_season_id = ? ORDER BY t.name`,
    [leagueSeasonId],
  );
}

export async function getTeam(id: number) {
  const rows = await query<AdminTeam>(
    `SELECT t.id, t.league_season_id, t.name,
            (SELECT COUNT(*) FROM team_players tp WHERE tp.team_id = t.id) AS players,
            (SELECT COUNT(*) FROM games g WHERE t.id IN (g.home_team_id, g.away_team_id)) AS games
     FROM teams t WHERE t.id = ?`,
    [id],
  );
  return rows[0] ?? null;
}

export type RosterRow = {
  player_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: "captain" | "player";
};

export function getRoster(teamId: number) {
  return query<RosterRow>(
    `SELECT p.id AS player_id, p.first_name, p.last_name, p.email, p.phone, tp.role
     FROM team_players tp JOIN players p ON p.id = tp.player_id
     WHERE tp.team_id = ?
     ORDER BY tp.role = 'captain' DESC, p.last_name, p.first_name`,
    [teamId],
  );
}

export type Venue = { id: number; name: string };

export function getVenues() {
  return query<Venue>("SELECT id, name FROM venues ORDER BY name");
}

export type AdminPage = {
  id: number;
  slug: string;
  title: string;
  body: string;
  category: "about" | "policy" | "rules" | "general" | "division";
  division_id: number | null;
  division_slug: string | null;
  image_url: string | null;
  sort_order: number;
  updated_at: Date;
};

const PAGE_SELECT = "SELECT p.*, d.slug AS division_slug FROM pages p LEFT JOIN divisions d ON d.id = p.division_id";

export function getAllPages() {
  return query<AdminPage>(
    `${PAGE_SELECT} ORDER BY FIELD(p.category,'about','division','rules','policy','general'), p.sort_order, p.title`,
  );
}

export async function getPageById(id: number) {
  const rows = await query<AdminPage>(`${PAGE_SELECT} WHERE p.id = ?`, [id]);
  return rows[0] ?? null;
}

export async function getDashboardCounts() {
  const rows = await query<{
    pending_scores: number;
    awaiting_scores: number;
    teams: number;
    new_registrations: number;
    messages_week: number;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM score_submissions WHERE status = 'pending') AS pending_scores,
       (SELECT COUNT(*) FROM registrations r
         JOIN league_seasons ls ON ls.id = r.league_season_id
         JOIN seasons s ON s.id = ls.season_id AND s.is_current = 1
         WHERE r.status = 'pending') AS new_registrations,
       (SELECT COUNT(*) FROM contact_messages
         WHERE created_at > NOW() - INTERVAL 7 DAY) AS messages_week,
       (SELECT COUNT(*) FROM games
         WHERE status = 'scheduled' AND starts_at < NOW()) AS awaiting_scores,
       (SELECT COUNT(*) FROM teams t
         JOIN league_seasons ls ON ls.id = t.league_season_id
         JOIN seasons s ON s.id = ls.season_id AND s.is_current = 1) AS teams`,
  );
  return rows[0];
}

// ---------- Seasons ----------

export type AdminSeason = {
  id: number;
  name: string;
  slug: string;
  starts_on: string | null;
  ends_on: string | null;
  is_current: number;
  registration_open: number;
  leagues: number;
  teams: number;
};

const SEASON_SELECT = `
  SELECT s.*,
    (SELECT COUNT(*) FROM league_seasons ls WHERE ls.season_id = s.id) AS leagues,
    (SELECT COUNT(*) FROM teams t JOIN league_seasons ls ON ls.id = t.league_season_id
      WHERE ls.season_id = s.id) AS teams
  FROM seasons s`;

export function getSeasons() {
  return query<AdminSeason>(`${SEASON_SELECT} ORDER BY s.starts_on IS NULL, s.starts_on DESC, s.id DESC`);
}

export async function getSeason(id: number) {
  const rows = await query<AdminSeason>(`${SEASON_SELECT} WHERE s.id = ?`, [id]);
  return rows[0] ?? null;
}

/** Every league, and whether / how it runs in the given season. */
export type SeasonLeagueRow = {
  league_id: number;
  league_name: string;
  division_name: string;
  format: string;
  day_of_week: string | null;
  tier: string | null;
  is_active: number;
  league_season_id: number | null;
  venue_id: number | null;
  fee_cents: number | null;
  max_teams: number | null;
  teams: number;
  registrations: number;
};

export function getSeasonLeagues(seasonId: number) {
  return query<SeasonLeagueRow>(
    `SELECT l.id AS league_id, l.name AS league_name, d.name AS division_name, l.format,
            l.day_of_week, l.tier, l.is_active,
            ls.id AS league_season_id, ls.venue_id, ls.fee_cents, ls.max_teams,
            (SELECT COUNT(*) FROM teams t WHERE t.league_season_id = ls.id) AS teams,
            (SELECT COUNT(*) FROM registrations r WHERE r.league_season_id = ls.id) AS registrations
     FROM leagues l
     JOIN divisions d ON d.id = l.division_id
     LEFT JOIN league_seasons ls ON ls.league_id = l.id AND ls.season_id = ?
     WHERE l.is_active = 1 OR ls.id IS NOT NULL
     ORDER BY d.sort_order,
       FIELD(l.day_of_week,'Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'),
       l.name`,
    [seasonId],
  );
}

// ---------- Leagues & divisions ----------

export type AdminLeague = {
  id: number;
  division_id: number;
  division_name: string;
  name: string;
  slug: string;
  format: "5v5" | "7v7" | "11v11";
  day_of_week: string | null;
  tier: string | null;
  is_active: number;
  seasons: number;
};

const LEAGUE_ADMIN_SELECT = `
  SELECT l.*, d.name AS division_name,
    (SELECT COUNT(*) FROM league_seasons ls WHERE ls.league_id = l.id) AS seasons
  FROM leagues l JOIN divisions d ON d.id = l.division_id`;

export function getAllLeagues() {
  return query<AdminLeague>(
    `${LEAGUE_ADMIN_SELECT}
     ORDER BY d.sort_order, l.is_active DESC,
       FIELD(l.day_of_week,'Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'),
       l.name`,
  );
}

export async function getLeagueById(id: number) {
  const rows = await query<AdminLeague>(`${LEAGUE_ADMIN_SELECT} WHERE l.id = ?`, [id]);
  return rows[0] ?? null;
}

// ---------- Venues ----------

export type AdminVenue = {
  id: number;
  name: string;
  address: string | null;
  map_url: string | null;
  uses: number;
};

const VENUE_SELECT = `
  SELECT v.*,
    (SELECT COUNT(*) FROM games g WHERE g.venue_id = v.id)
    + (SELECT COUNT(*) FROM league_seasons ls WHERE ls.venue_id = v.id)
    + (SELECT COUNT(*) FROM tournaments t WHERE t.venue_id = v.id) AS uses
  FROM venues v`;

export function getAllVenues() {
  return query<AdminVenue>(`${VENUE_SELECT} ORDER BY v.name`);
}

export async function getVenue(id: number) {
  const rows = await query<AdminVenue>(`${VENUE_SELECT} WHERE v.id = ?`, [id]);
  return rows[0] ?? null;
}

// ---------- Registrations ----------

export type RegistrationStatus = "pending" | "paid" | "confirmed" | "waitlist" | "cancelled";

export type AdminRegistration = {
  id: number;
  league_season_id: number;
  type: "team" | "individual";
  team_name: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  notes: string | null;
  waiver_accepted_at: Date | null;
  status: RegistrationStatus;
  created_at: Date;
  league_name: string;
  division_name: string;
  season_name: string;
  placed_team_id: number | null;
  placed_team_name: string | null;
  pay_token: string | null;
  pay_link_sent_at: Date | null;
  fee_cents: number | null;
  paid_cents: number | null; // amount of the paid Stripe payment, if any
};

const REGISTRATION_SELECT = `
  SELECT r.*, l.name AS league_name, d.name AS division_name, s.name AS season_name,
         rp.team_id AS placed_team_id, t.name AS placed_team_name, ls.fee_cents,
         (SELECT p.amount_cents FROM payments p
          WHERE p.registration_id = r.id AND p.status = 'paid' LIMIT 1) AS paid_cents
  FROM registrations r
  JOIN league_seasons ls ON ls.id = r.league_season_id
  JOIN leagues l   ON l.id = ls.league_id
  JOIN divisions d ON d.id = l.division_id
  JOIN seasons s   ON s.id = ls.season_id
  LEFT JOIN registration_placements rp ON rp.registration_id = r.id
  LEFT JOIN teams t ON t.id = rp.team_id`;

/** Registrations for the current season, newest first. */
export function getRegistrations(filter: { status?: RegistrationStatus; leagueSeasonId?: number }) {
  const where = ["s.is_current = 1"];
  const params: unknown[] = [];
  if (filter.status) {
    where.push("r.status = ?");
    params.push(filter.status);
  }
  if (filter.leagueSeasonId) {
    where.push("r.league_season_id = ?");
    params.push(filter.leagueSeasonId);
  }
  return query<AdminRegistration>(
    `${REGISTRATION_SELECT} WHERE ${where.join(" AND ")} ORDER BY r.created_at DESC`,
    params,
  );
}

export async function getRegistration(id: number) {
  const rows = await query<AdminRegistration>(`${REGISTRATION_SELECT} WHERE r.id = ?`, [id]);
  return rows[0] ?? null;
}

// ---------- Discipline ----------

export type AdminDiscipline = {
  id: number;
  player_id: number | null;
  team_id: number | null;
  game_id: number | null;
  card: "yellow" | "blue" | "red" | null;
  games_suspended: number;
  notes: string | null;
  created_at: Date;
  player_name: string | null;
  team_name: string | null; // the team itself, or the player's team in that game
  game_label: string | null;
  game_starts_at: Date | null;
};

/** Most recent records. For a player, the team shown is the one they played for in that game. */
export function getDisciplineRecords(limit = 200) {
  return query<AdminDiscipline>(
    `SELECT dr.*,
            CONCAT(p.first_name, ' ', p.last_name) AS player_name,
            COALESCE(t.name, (
              SELECT pt.name FROM team_players tp JOIN teams pt ON pt.id = tp.team_id
              WHERE tp.player_id = dr.player_id AND tp.team_id IN (g.home_team_id, g.away_team_id)
              LIMIT 1)) AS team_name,
            CONCAT(ht.name, ' vs ', awt.name) AS game_label,
            g.starts_at AS game_starts_at
     FROM discipline_records dr
     LEFT JOIN players p ON p.id = dr.player_id
     LEFT JOIN teams t   ON t.id = dr.team_id
     LEFT JOIN games g   ON g.id = dr.game_id
     LEFT JOIN teams ht  ON ht.id = g.home_team_id
     LEFT JOIN teams awt ON awt.id = g.away_team_id
     ORDER BY dr.created_at DESC LIMIT ?`,
    [limit],
  );
}

export type LeaguePlayer = { player_id: number; name: string; team_name: string };

/** Everyone on a roster in this league season, for the discipline form. */
export function getLeaguePlayers(leagueSeasonId: number) {
  return query<LeaguePlayer>(
    `SELECT p.id AS player_id, CONCAT(p.first_name, ' ', p.last_name) AS name, t.name AS team_name
     FROM teams t
     JOIN team_players tp ON tp.team_id = t.id
     JOIN players p ON p.id = tp.player_id
     WHERE t.league_season_id = ?
     ORDER BY t.name, p.last_name, p.first_name`,
    [leagueSeasonId],
  );
}

// ---------- Staff, tournaments, messages ----------

export type AdminStaff = {
  id: number;
  name: string;
  role: string;
  bio: string | null;
  email: string | null;
  photo_url: string | null;
  sort_order: number;
};

export function getAllStaff() {
  return query<AdminStaff>("SELECT * FROM staff ORDER BY sort_order, name");
}

export async function getStaffMember(id: number) {
  const rows = await query<AdminStaff>("SELECT * FROM staff WHERE id = ?", [id]);
  return rows[0] ?? null;
}

export type AdminTournament = {
  id: number;
  name: string;
  slug: string;
  starts_on: string | null;
  ends_on: string | null;
  venue_id: number | null;
  venue_name: string | null;
  description: string | null;
  registration_url: string | null;
  is_published: number;
};

const TOURNAMENT_SELECT = `
  SELECT t.*, v.name AS venue_name FROM tournaments t LEFT JOIN venues v ON v.id = t.venue_id`;

export function getAllTournaments() {
  return query<AdminTournament>(`${TOURNAMENT_SELECT} ORDER BY t.starts_on IS NULL, t.starts_on DESC`);
}

export async function getTournament(id: number) {
  const rows = await query<AdminTournament>(`${TOURNAMENT_SELECT} WHERE t.id = ?`, [id]);
  return rows[0] ?? null;
}

export type ContactMessage = {
  id: number;
  name: string;
  email: string;
  message: string;
  created_at: Date;
};

export function getContactMessages() {
  return query<ContactMessage>("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200");
}
