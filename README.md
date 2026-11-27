# Grand River Soccer Club website

A modern rebuild of grandriversoccer.com: Next.js (App Router) + TypeScript + MySQL + Tailwind CSS.

## Setup

You need Node.js 20+ and MySQL 8+.

```bash
npm install
cp .env.example .env.local      # then fill in your MySQL password
npm run db:setup                # creates the database, tables and starter data
npm run dev                     # open http://localhost:3000
```

`db:setup` asks for your MySQL password twice (once per file). You can also run
`db/schema.sql` and then `db/seed.sql` from MySQL Workbench.

## Site map

| URL | Page | Data comes from |
| --- | --- | --- |
| `/` | Home: hero, divisions, this week's games | seasons, divisions, leagues, games |
| `/about` | Mission & Values | pages (`mission-values`) |
| `/about/team` | Meet the Team | staff |
| `/about/contact` | Contact Us + form | pages (`contact`), saves to contact_messages |
| `/divisions/[division]` | Women's / Men's / Co-Ed overview | divisions, leagues |
| `/divisions/[division]/rules` | Division rules | pages (`rules-<division>`) |
| `/divisions/[division]/[league]` | Standings, schedule, results | standings view, games |
| `/submit-score` | Captains submit results | games, saves to score_submissions |
| `/register` | League registration + waiver | leagues, saves to registrations |
| `/tournaments` | Tournaments | tournaments |
| `/policies`, `/policies/[slug]` | Discipline, refund, privacy, social media, FAQ, waiver | pages |

The navigation menu is built from the database, so adding a league or a policy page
makes it appear in the menu automatically.

## How standings work

Standings are never typed in by hand. The `standings` view in `db/schema.sql` calculates
GP / W / D / L / GF / GA / GD / PTS from every game with `status = 'final'`.

Score flow: captain submits on `/submit-score` → row in `score_submissions` (pending) →
an admin approves it → the score is copied to `games` and the game is marked `final` →
standings update.

## Database design

The schema is in BCNF: every fact is stored in exactly one place.

- `leagues` is the league itself (division, format, night, tier). `league_seasons`
  is that league running in one season (venue, fee, max teams). Teams and
  registrations belong to a league season.
- A game's league comes from its teams. It isn't stored on `games`, and triggers make
  sure both teams are in the same league season.
- Captains are `team_players` rows with `role = 'captain'`. Their contact details are on `players`.
- A `discipline_records` row is against a player or a team, never both.
- Form tables (`registrations`, `score_submissions`, `contact_messages`) keep names and
  emails exactly as typed. They record what was sent, not who the person is.

## Editing page text

Text pages (mission, rules, policies, FAQ, waiver) are rows in the `pages` table. Format:

```
A paragraph.

## A heading

- a list item
- another item
```

## Project layout

```
db/schema.sql         tables + standings view
db/seed.sql           divisions & leagues from the current site, sample teams/games, placeholder text
src/lib/db.ts         MySQL connection pool + query helpers
src/lib/queries.ts    every SELECT the site uses
src/lib/types.ts      TypeScript types for the rows
src/components/       Header (menu), Footer, GameList, Prose, ...
src/app/              one folder per page (App Router)
```

## Still to build

- Admin area (login, approve scores, enter schedules, manage teams, edit pages)
- Online payment for registration
- Club crest in the header (`/public/logo.png`)
- Real content to replace the placeholders in `db/seed.sql`
