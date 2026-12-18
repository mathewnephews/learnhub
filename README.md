# LearnHub

A marketplace for business training in Belgium and the Netherlands. Companies search courses, compare offers from several vetted training providers on price, date and location, and book seats for their staff in one flow. Training providers list their courses and pay a commission per booking.

The site is available in Dutch (`/nl`), French (`/fr`) and English (`/en`).

## What's in this version

- **Home**: search on topic, place and date, categories, courses starting soon.
- **Search** (`/[lang]/courses`): filters for category, country, city, format, teaching language, max price and start date, plus sorting. Filtering runs in the browser on the loaded catalogue (`src/lib/search.ts`); move it to SQL once the catalogue grows large.
- **Course page** (`/[lang]/courses/[slug]`): every provider's offer side by side, with dates, seats left and a booking summary.
- **Booking** (`/[lang]/courses/[slug]/book`): company details and participant names. Seats are reserved in a database transaction, so two people can't book the last seat at the same time.
- **Confirmation** (`/[lang]/bookings/[reference]`).
- **In-company quote request** (`/[lang]/in-company`) and **provider application** (`/[lang]/partners`). Both are stored in the database.

Visitors to `/` are sent to their browser's language (or the one they picked before), with Dutch as the default.

## Tech stack

| Part | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, server components, server actions), TypeScript |
| Styling | Tailwind CSS 4 plus a small set of plain CSS classes in `src/app/globals.css` |
| Database | SQLite through [libSQL](https://github.com/tursodatabase/libsql) and [Drizzle ORM](https://orm.drizzle.team) |
| Validation | Zod |
| Translations | Dictionaries in `src/i18n/dictionaries/{nl,fr,en}.ts`; course content is stored per language in the database |

## Getting started

Requirements: Node.js 20 or newer.

```bash
npm install
cp .env.example .env      # optional: the defaults work locally
npm run db:setup          # creates data/learnhub.db and fills it with demo data
npm run dev               # http://localhost:3000
```

## Database

The database lives in this repository as code:

- `src/db/schema.ts`: tables (categories, providers, courses, offers, sessions, bookings, participants, quote requests, provider applications).
- `drizzle/`: SQL migrations generated from the schema.
- `scripts/seed.ts`: demo catalogue. Session dates are generated relative to today, so the demo never looks out of date.

The database file itself (`data/learnhub.db`) is not committed. It's rebuilt from the migrations and seed with `npm run db:setup`.

| Command | What it does |
| --- | --- |
| `npm run db:generate` | Create a new migration after you change `schema.ts` |
| `npm run db:migrate` | Apply migrations to the database in `DATABASE_URL` |
| `npm run db:seed` | Wipe the database and load the demo data (this also deletes bookings) |
| `npm run db:setup` | Migrate and seed |
| `npm run db:studio` | Browse the data in Drizzle Studio |

## Deploying

The same code runs on a local SQLite file and on a hosted libSQL database, so nothing changes between development and production.

1. Create a database at [Turso](https://turso.tech) (there's a free tier) in an EU region.
2. Set `DATABASE_URL=libsql://…` and `DATABASE_AUTH_TOKEN=…` and run `npm run db:migrate` (and `npm run db:seed` only if you want the demo data).
3. Deploy to [Vercel](https://vercel.com) (or any Node.js host) with the same two environment variables. They are needed at build time too, because the course pages are pre-rendered and then refreshed every few minutes.

Hosts with a persistent disk (a VPS, Fly.io, Railway) can also keep using a plain SQLite file.

## Online demo (GitHub Pages)

`npm run build:demo` builds a static copy of the site into `out/`. Browsing, searching, comparing and the booking flow all work, but nothing is saved: there is no server, forms only show a confirmation, and the data is the seed data from build time. A yellow bar on every page says so.

The workflow in `.github/workflows/pages.yml` builds and publishes it on every push to `main`, and every Monday so the demo dates stay in the future. To switch it on, go to **Settings > Pages** in the repository and set **Source** to **GitHub Actions**. GitHub Pages for a private repository needs a paid GitHub plan, and the published site is public either way.

How the demo build differs (see `next.config.ts`): it uses `output: "export"`, the server actions are swapped for `src/lib/demo-actions.ts`, and `src/proxy.ts` is skipped. The root page (`out/index.html`, written by `scripts/demo-root.mjs`) picks the visitor's language in the browser.

To try it locally: `BASE_PATH= npm run build:demo && npx serve out`.

## Demo data

All providers, prices and dates in `scripts/seed.ts` are made up. Replace them with real partners before launch.

## Not built yet

- Confirmation e-mails to customers, participants and providers (marked `TODO` in `src/app/actions.ts`).
- Online payment, and invoicing with payouts to providers.
- Accounts: a company account with booking history and certificates, a provider dashboard to manage courses and sessions, and an admin area to approve providers and handle quote requests.
- Terms, privacy and cookie pages.
- VAT rules per case. Bookings currently use 21% for both countries; some training is VAT-exempt (for example CRKBO-registered providers in the Netherlands), so check this with an accountant.
