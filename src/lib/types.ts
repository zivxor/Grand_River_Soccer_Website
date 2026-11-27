export type Season = {
  id: number;
  name: string;
  slug: string;
  starts_on: string | null; // "YYYY-MM-DD"
  ends_on: string | null;
  is_current: number;
  registration_open: number;
};

export type Division = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
};

export type League = {
  id: number; // league_seasons.id
  league_id: number;
  season_id: number;
  division_id: number;
  name: string;
  slug: string;
  format: "5v5" | "7v7" | "11v11";
  day_of_week: string | null;
  tier: string | null;
  fee_cents: number | null;
  max_teams: number | null;
  division_slug: string;
  division_name: string;
  season_name: string;
  venue_name: string | null;
};

export type StandingRow = {
  team_id: number;
  team_name: string;
  gp: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
};

export type Game = {
  id: number;
  starts_at: Date;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  status: "scheduled" | "final" | "cancelled";
  venue_name: string | null;
  league_name: string;
  league_slug: string;
  division_slug: string;
};

export type Page = {
  slug: string;
  title: string;
  body: string;
  category: "about" | "policy" | "rules" | "general" | "division";
  division_id: number | null;
  image_url: string | null;
  updated_at: Date;
};

export type Staff = {
  id: number;
  name: string;
  role: string;
  bio: string | null;
  email: string | null;
  photo_url: string | null;
};

export type Tournament = {
  id: number;
  name: string;
  slug: string;
  starts_on: string | null; // "YYYY-MM-DD"
  ends_on: string | null;
  description: string | null;
  registration_url: string | null;
  venue_name: string | null;
};
