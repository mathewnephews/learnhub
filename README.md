# Upwise

Upwise (upwise.be) is a marketplace for business training in Belgium. Companies search courses, compare offers from several vetted training providers on date, place and language, and book seats for their staff, or ask for an in-company quote. It starts with safety training (VCA, forklift, working at height, first aid, Code 95 and more) and is built to add other topics later.

The site is available in Dutch (`/nl`), French (`/fr`) and English (`/en`).

## What's in this version

- **Home**: search on topic, place and date, categories, courses starting soon.
- **Search** (`/[lang]/courses`): filters for category, country, city, format, teaching language, max price and start date, plus sorting. Filtering runs in the browser on the loaded catalogue (`src/lib/search.ts`); move it to SQL once the catalogue grows large.
- **Course page** (`/[lang]/courses/[slug]`): every provider's offer side by side, with dates, seats left and a booking summary.
- **Booking** (`/[lang]/courses/[slug]/book`): company details and participant names. Seats are reserved in a database transaction, so two people can't book the last seat at the same time.
- **Confirmation** (`/[lang]/bookings/[reference]`).
- **Provider page** (`/[lang]/providers/[slug]`): about the provider, its recognitions and all its upcoming courses.
- **In-company quotes**: a request is sent to providers that offer the course (or all providers for "other"). Each provider gets a private link (`/[lang]/quote-invite/[token]`) to send a quote; the customer compares quotes and picks one on their own private link (`/[lang]/quotes/[token]`). The accepted quote records the 7.5% in-company commission.
- **Online payment** for courses with a price, through Mollie. Courses with "price on request" are invoiced later, as before. A failed payment cancels the booking and frees the seats.
- **E-mails** to customers and providers for bookings and quotes, through Resend.
- **Info pages** (`/[lang]/info/terms`, `privacy`, `ranking`): draft terms, privacy statement and how offers are ranked, in `src/content/legal.ts`. They need a lawyer's review and the operator's company details before launch.
- **In-company quote request** (`/[lang]/in-company`) and **provider application** (`/[lang]/partners`). Both are stored in the database.

### Portals (login with an e-mail link)

Users log in at `/[lang]/login` with a one-time link sent by e-mail (no passwords, `src/lib/auth.ts`). Each user has one role and sees one portal:

- **Provider portal** (`/[lang]/provider`): courses and prices per place, dates and seats, registrations with participant lists (and confirming the price of "price on request" bookings), in-company quote requests, proof documents for Upwise to check, the public profile, and subscription and commission with a monthly statement. This is the only place where subscription prices appear.
- **Upwise admin** (`/[lang]/admin`, MCL Opleidingen): approve provider applications (creates the provider and e-mails a login link), put providers on or off the site, set plan and commission per provider, check documents, follow all bookings, create invoices from MCL to customers, commissions and payouts per provider and month (also as CSV), complaints, user accounts and the e-mail outbox.
- **Company portal** (`/[lang]/account`): employees, bookings and in-company requests, training history per employee, invoices (print or save as PDF), questions and complaints, and company details. Bookings and quote requests made while logged in are linked to the company; participants with an employee's name are linked to that employee.

Every page and server action checks the role and that the record belongs to the user's provider or company (`src/app/portal-actions.ts`). Uploaded documents are stored on disk (`UPLOAD_DIR`, default `data/uploads`) until object storage is chosen (`src/lib/files.ts`).

Demo accounts (created by `npm run db:seed:demo`, all made-up data): `admin@example.com` (Upwise admin), `opleider@example.com` (MCL Opleidingen's provider portal) and `hr@example.com` (company "Voorbeeld NV"). In development without a mail service, the login link is shown on screen; set `LOGIN_LINK_ON_SCREEN=1` to allow that in a closed test on a server. The static demo has no logins: `/[lang]/login` links to each portal filled with the example data, and forms save nothing.

Visitors to `/` are sent to their browser's language (or the one they picked before), with Dutch as the default.

## Markets, categories and terms

- **Countries:** `src/lib/markets.ts` lists the countries the site is open in. It is Belgium only for now; add `"NL"` to show the Netherlands again in search and forms. Belgian offers carry a region (Flanders, Brussels, Wallonia) for the region filter.
- **Categories:** set in `scripts/seed.ts`. The nine safety domains from the business plan come first, followed by broader topics (technical, personal development). Categories with no upcoming courses are hidden on the site.
- **Commercial terms:** `src/lib/commercial.ts` holds the commission (10% open courses, 7.5% in-company) and the provider subscriptions. Subscription prices are for the provider portal only and are never shown on the public site.

## Test mode (no outside accounts)

Without `RESEND_API_KEY` and `MOLLIE_API_KEY` the site runs in test mode. E-mails are not sent: they are printed in the server log and stored in the `emails` table, so you can open the quote links from there. Bookings with a price go to a simulated checkout page (`/[lang]/bookings/[reference]/pay`) where you choose "paid" or "failed". See `.env.example` for the settings that switch on real e-mail and payments.

In the static demo, the in-company form leads to an example comparison page (`/[lang]/quotes/demo`), and `/[lang]/quote-invite/demo` shows what a provider sees.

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
npm run db:setup          # creates data/upwise.db and fills it with demo data
npm run dev               # http://localhost:3000
```

## Database

The database lives in this repository as code:

- `src/db/schema.ts`: tables (categories, providers, courses, offers, sessions, bookings, participants, quote requests, provider applications, and for the portals: users, login tokens and sessions, companies, employees, provider documents, invoices, complaints).
- `drizzle/`: SQL migrations generated from the schema.
- `seed/mcl.json`: the training calendar of [MCL Opleidingen](https://mclopleidingen.be/opleidingskalender/) (courses, dates, places, free seats). `npm run import:mcl` downloads a fresh copy.
- `scripts/seed.ts`: loads `seed/mcl.json` into the database. The calendar has no prices or descriptions, so offers are saved as "price on request" and each course gets a short description of its category. Durations come from the course name where it says so (for example "Heftruck 2 daagse"), and Code 95 modules are 7 hours.

The database file itself (`data/upwise.db`) is not committed. It's rebuilt from the migrations and seed with `npm run db:setup`.

| Command | What it does |
| --- | --- |
| `npm run db:generate` | Create a new migration after you change `schema.ts` |
| `npm run db:migrate` | Apply migrations to the database in `DATABASE_URL` |
| `npm run import:mcl` | Download the latest MCL calendar into `seed/mcl.json` |
| `npm run db:seed` | Wipe the database and load `seed/mcl.json` (this also deletes bookings) |
| `npm run db:seed:demo` | Add the demo accounts and example data for the portals (`scripts/seed-demo.ts`) |
| `npm run db:setup` | Migrate, seed and add the demo data |
| `npm run db:studio` | Browse the data in Drizzle Studio |

## Deploying

See [ARCHITECTURE.md](ARCHITECTURE.md) for the architecture, hosting options with prices, and the recommended path from free pilot to launch.

The same code runs on a local SQLite file and on a hosted libSQL database, so nothing changes between development and production.

1. Create a database at [Turso](https://turso.tech) (there's a free tier) in an EU region.
2. Set `DATABASE_URL=libsql://…` and `DATABASE_AUTH_TOKEN=…` and run `npm run db:migrate` (and `npm run db:seed` only if you want the demo data).
3. Deploy to [Vercel](https://vercel.com) (or any Node.js host) with the same two environment variables. They are needed at build time too, because the course pages are pre-rendered and then refreshed every few minutes.

Hosts with a persistent disk (a VPS, Fly.io, Railway) can also keep using a plain SQLite file.

## Online demo (GitHub Pages)

`npm run build:demo` builds a static copy of the site into `out/`. Browsing, searching, comparing and the booking flow all work, but nothing is saved: there is no server, forms only show a confirmation, and the data is the seed data from build time. A yellow bar on every page says so.

The workflow in `.github/workflows/pages.yml` builds and publishes it on every push to `main`, and every morning with the latest MCL calendar. To switch it on, go to **Settings > Pages** in the repository and set **Source** to **GitHub Actions**. GitHub Pages for a private repository needs a paid GitHub plan, and the published site is public either way.

How the demo build differs (see `next.config.ts`): it uses `output: "export"`, the server actions are swapped for `src/lib/demo-actions.ts`, and `src/proxy.ts` is skipped. The root page (`out/index.html`, written by `scripts/demo-root.mjs`) picks the visitor's language in the browser.

To try it locally: `BASE_PATH= npm run build:demo && npx serve out`.

## Catalogue data

The catalogue comes from MCL Opleidingen's public calendar. Course names are shown as MCL writes them, in every site language. Prices are not on their calendar and are shown as "price on request"; a booking for such an offer is a request whose price the provider confirms.

## Not built yet

- Confirmation e-mails to customers, participants and providers (marked `TODO` in `src/app/actions.ts`).
- Online payment, and invoicing with payouts to providers.
- Accounts: a company account with booking history and certificates, a provider dashboard to manage courses and sessions, and an admin area to approve providers and handle quote requests.
- Terms, privacy and cookie pages.
- VAT rules per case. Bookings currently use 21% for both countries; some training is VAT-exempt (for example CRKBO-registered providers in the Netherlands), so check this with an accountant.
