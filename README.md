# Grand River Soccer Club website

A modern rebuild of grandriversoccer.com: Next.js (App Router) + TypeScript + MySQL + Tailwind CSS.

## Setup

You need Node.js 20.9+, MySQL 8.0.16+ and, for the demo data only, Python 3.9+.

```bash
npm install
cp .env.example .env.local      # then fill in your MySQL password (every setting is explained in it)
npm run db:setup                # creates the database, tables and starter data
npm run admin:create            # make your admin login
npm run db:demo                 # optional: fill it with a fictional season for demos
npm run dev                     # open http://localhost:3000
```

The `db:*` and `admin:create` commands read the database settings from `.env.local`.
They don't need the `mysql` command-line client. `db:setup` **erases** the database it
points at and starts fresh.

## Deploying (Vercel + hosted MySQL)

Vercel runs the site; the database lives with a MySQL host. The host must allow
**triggers** and **CHECK constraints** (MySQL 8.0.16+), e.g. Aiven for MySQL or Railway.
PlanetScale and TiDB don't support triggers, so they won't work.

1. **Create the database** with your MySQL host. Put its host, port, user, password and
   CA certificate in `.env.production.local` (git ignores it).
2. **Set it up** from your computer:
   ```bash
   npm run db:setup:prod        # tables + starter data (asks you to type the host name)
   npm run db:demo:prod         # optional: fictional season for a demo
   npm run admin:create:prod    # your admin login on the hosted site
   ```
3. **Deploy on Vercel:** import the GitHub repo (or run `npx vercel`), then add every
   non-empty line of `.env.production.local` under Project → Settings → Environment
   Variables, and redeploy. Set `SITE_URL` to the site's address.
4. **Stripe and email** (optional): add their keys there too, and point the Stripe
   webhook at `https://<your site>/api/stripe/webhook`.

Times are stored in UTC and shown in Toronto time, so it doesn't matter which
timezone Vercel or the database runs in.

## Site map

| URL | Page | Data comes from |
| --- | --- | --- |
| `/` | Home: hero, divisions, this week's games | seasons, divisions, leagues, games |
| `/about` | Mission & Values | pages (`mission-values`) |
| `/about/team` | Meet the Team | staff |
| `/about/contact` | Contact Us + form | pages (`contact`), saves to contact_messages |
| `/divisions/[division]` | Women's / Men's / Co-Ed overview | divisions, leagues, division pages |
| `/divisions/[division]/rules` | Division rules | pages (`rules-<division>`) |
| `/divisions/[division]/info/[slug]` | Extra pages in a division's menu, e.g. Women's → OSL Competitive Team | pages (category `division`) |
| `/divisions/[division]/[league]` | Standings, schedule, results | standings view, games |
| `/submit-score` | Captains submit results | games, saves to score_submissions |
| `/register` | League registration + waiver | leagues, saves to registrations |
| `/pay/[token]` | A team's private page for paying its fee | registrations, payments, Stripe |
| `/tournaments` | Tournaments | tournaments |
| `/policies`, `/policies/[slug]` | Discipline, refund, privacy, social media, FAQ, waiver | pages |
| `/admin` | Admin area (login required) | see below |
| `/api/stripe/webhook` | Stripe reports payments here (not a page) | payments |
| `/competitive-womens-soccer` | Old site address, redirects to the OSL page | `next.config.ts` |

## Admin area

League staff log in at `/admin/login`. There's no sign-up page: create accounts with
`npm run admin:create` (`admin:create:prod` for the hosted site). Run it again with the
same email to reset a password.

**Week to week**

| URL | What staff do there |
| --- | --- |
| `/admin` | Dashboard: scores to review, games with no score, new registrations, messages |
| `/admin/scores` | Approve or reject captains' score submissions |
| `/admin/schedule` | Add games, change times/venues, fix scores, cancel or delete games |
| `/admin/teams` | Add/rename/delete teams, manage rosters and captains |
| `/admin/registrations` | Review sign-ups, set status, turn a team registration into a team or put an individual on one |
| `/admin/discipline` | Record cards and suspensions against a player or a team |
| `/admin/messages` | Read Contact Us messages |

**Setup and content**

| URL | What staff do there |
| --- | --- |
| `/admin/seasons` | Create a season (copying last season's leagues), pick its leagues, fees and venues, open registration, make it current |
| `/admin/leagues` | Add, edit and retire leagues |
| `/admin/venues` | Venues used by games, leagues and tournaments |
| `/admin/tournaments` | Tournament listings (hidden until published) |
| `/admin/staff` | The Meet the Team page |
| `/admin/pages` | Edit mission, rules, policies, FAQ, waiver; add policy pages and pages in a division's menu, with an optional photo |

Starting a new season: **Seasons → New season** (copy the leagues from the last one) →
check fees and venues → **Open registration** → **Make this the current season** when
the site should switch over.

Passwords are hashed with scrypt. After 5 wrong passwords for one email (or 20 from one IP)
in 15 minutes, logins are refused until the 15 minutes are up. Sessions last 14 days and are stored in
`admin_sessions` (only a hash of the cookie). Every admin page **and** server action calls
`requireAdmin()` from `src/lib/auth.ts`. Add that call to anything new under `/admin`.

The navigation menu is built from the database, so adding a league, a policy page or a
division page makes it appear in the menu automatically.

## Demo data (for pitching)

`npm run db:demo` (or `db:demo:prod` for the hosted database) loads a full, made-up
season on top of `db:setup` so every page has something real-looking to show:

- The current season becomes one that's halfway through: 6 weeks of results, 6 weeks to go,
  registration still open. It's regenerated each time with dates relative to that day, so
  **re-run it the day before a demo** to keep "This week's games" current.
- All 12 leagues: 84 teams with full rosters and captains, 504 games, fees and two venues.
- Things for the admin dashboard to show: scores waiting for approval, games with no score,
  new registrations and a waitlist, unpaid team fees, discipline records, contact messages.
- Sample Meet the Team profiles and two tournaments.

Everything is fictional (all emails are `@example.com`). Run it on a site used for demos
only, **never once real teams have signed up**: it first deletes all teams, players, games,
score submissions, registrations, payments, discipline records, venues, staff, tournaments
and contact messages.
To change the data, edit `scripts/make-demo-sql.py` (it writes `db/demo.sql`, which isn't
kept in git). Needs Python 3.9+.

## How standings work

Standings are never typed in by hand. The `standings` view in `db/schema.sql` calculates
GP / W / D / L / GF / GA / GD / PTS from every game with `status = 'final'`.

Score flow: captain submits on `/submit-score` → row in `score_submissions` (pending) →
an admin approves it on `/admin/scores` → the score is copied to `games` and the game is marked `final` →
standings update.

## Team fee payments (Stripe)

1. A team registers → it gets a private pay link (`/pay/<token>`), lands on it straight away,
   and the link is emailed to the contact. It can pay then or later from the email.
   The link is also emailed when staff move a team off the waitlist, and staff can resend it
   from the registration's admin page (**Email pay link**).
2. **Pay now** opens Stripe Checkout for the league's fee for that season (in CAD).
3. Stripe tells the site the payment went through (the webhook at `/api/stripe/webhook`,
   and again when the payer comes back), the payment is recorded in `payments`, and the
   registration moves from pending to paid.

Individual registrations don't pay online. Fees paid another way (e-Transfer, cash) are
recorded on the registration's admin page, so `payments` is always the full record of who
has paid. Refund Stripe payments in the Stripe dashboard; the webhook marks them refunded.

**Setting up Stripe**

1. Create a Stripe account for the club and copy the **secret key** (start with the test key,
   `sk_test_...`) into `STRIPE_SECRET_KEY`: in `.env.local` on your computer, and in Vercel's
   Environment Variables for the live site. The same goes for the settings below.
2. Set `SITE_URL` to the site's public address.
3. In Stripe → Developers → Webhooks, add an endpoint `https://<your site>/api/stripe/webhook`
   with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.expired` and `charge.refunded`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. Testing on your own computer: install the Stripe CLI and run
   `stripe listen --forward-to localhost:3000/api/stripe/webhook`. It prints a `whsec_...`
   secret to use. Pay with card `4242 4242 4242 4242`, any future date, any CVC.
5. To go live, swap in the live secret key and a live-mode webhook.

Without `STRIPE_SECRET_KEY`, pay links still work but only show the fee, and no pay-link
emails are sent.

**Setting up email**

Fill in the `SMTP_*` and `EMAIL_FROM` settings (`.env.local`, and Vercel for the live site) with any mail server the
club can send from (Google Workspace with an app password, the web host's mail server,
or a sending service like Postmark or Brevo). Without them, emails are skipped and a line
is written to the server log instead. For real use, send from an address on the club's own
domain and set up SPF/DKIM for it, or messages may land in spam.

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
- Which team a registration was put on is its own table (`registration_placements`),
  and `payments` is the one record of who has paid (Stripe or offline).
- All dates with a time (`DATETIME`/`TIMESTAMP`) are stored in UTC and shown in Toronto
  time. Plain days (`DATE`, e.g. season and tournament dates) are calendar days.

## Editing page text

Text pages (mission, rules, policies, FAQ, waiver, division pages like the OSL team) are
rows in the `pages` table, edited in **Admin → Page text**. Email addresses and `https://`
links in the text become clickable automatically. Format:

```
A paragraph.

## A heading

- a list item
- another item
```

## Project layout

```
db/schema.sql               tables, standings views, game triggers
db/seed.sql                 divisions & leagues from the current site, sample teams/games, placeholder text
db/demo.sql                 generated demo season (not in git; see Demo data)
scripts/run-sql.mjs         runs the .sql files (db:setup, db:demo)
scripts/create-admin.mjs    admin:create
scripts/make-demo-sql.py    writes db/demo.sql
scripts/db-connect.mjs      database settings shared by the scripts
public/                     club crest (logo.png) and page photos (images/)
src/app/                    one folder per page (App Router); admin/ is the admin area,
                            pay/ the team fee page, api/stripe/webhook the Stripe webhook
src/app/icon.png            browser tab icon (the crest)
src/components/             Header (menu), Footer, GameList, Prose, ...
src/components/admin/       forms and buttons used by the admin pages
src/lib/db.ts               MySQL connection pool (UTC, TLS) + query helpers
src/lib/queries.ts          the public site's SELECTs
src/lib/admin-queries.ts    the admin area's SELECTs
src/lib/auth.ts             admin login sessions and lockout
src/lib/password.ts         password hashing (scrypt)
src/lib/payments.ts         team fees: pay links, Stripe results, offline payments
src/lib/stripe.ts           Stripe client
src/lib/email.ts            outgoing email (SMTP) and the pay-link email
src/lib/form.ts             reading and checking admin form input
src/lib/format.ts           dates, times, fees, page URLs
src/lib/types.ts            TypeScript types for the rows
```

## Still to build

- Admin accounts can only be added from the command line (`npm run admin:create`)
- Divisions (Women's / Men's / Co-Ed) are only editable in the database
- Payment reminder emails for teams that haven't paid (needs a scheduled job)
- Real content to replace the placeholders in `db/seed.sql`
