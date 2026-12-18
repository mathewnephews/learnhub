# Upwise architecture and hosting plan

This document describes how Upwise.be is built today, how the planned features fit into it, and where to host it. The hosting plan starts free and grows in small steps, without rewriting the app.

Prices and limits were checked on 18 December 2026. They change often, so check the linked pages before you sign up. Prices exclude VAT.

## 1. What Upwise has to do

Upwise is a marketplace for business training in Belgium. Companies search and compare courses from several providers, book seats or ask for an in-company quote, and Upwise earns a commission (10% on open courses, 7.5% on in-company work) plus provider subscriptions.

| Now (demo) | Planned (MVP from the business plan) |
| --- | --- |
| Search, compare, course pages, booking form, quote request, provider application | Online payment for bookings, invoices and payouts to providers |
| Catalogue from the MCL Opleidingen calendar | Providers manage their own courses and sessions |
| NL, FR, EN | Quote flow: providers answer a request, the company picks one |
| Static demo on GitHub Pages | Three portals: company, provider, Upwise admin |
| | Confirmation e-mails, terms, privacy and cookie pages |

What this means for the architecture:

- **Mostly reads.** Visitors browse far more than they book. Pages can be cached and refreshed every few minutes.
- **A few writes that must be right.** Bookings, seats, payments and quotes need transactions and a database that is backed up.
- **Personal data of EU citizens** (participant names, company contacts). It should be stored in the EU and covered by data processing agreements.
- **Small team, small budget.** Little to maintain, and no lock-in that forces a rewrite later.

## 2. Current architecture

```
Browser (NL / FR / EN)
   │
   ▼
Next.js 16 app (one codebase)
   ├─ src/proxy.ts            picks the visitor's language on "/"
   ├─ src/app/[lang]/…        pages, server-rendered and cached (refresh every 60–300 s)
   ├─ src/app/actions.ts      server actions: booking, quote request, provider application
   ├─ src/lib/                catalogue queries, search, markets, commercial terms
   └─ src/db/                 Drizzle schema + libSQL client
            │
            ▼
SQLite / libSQL database
   local: file data/upwise.db     production: Turso (libsql://…), same driver
```

### Stack

| Part | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16, App Router, server components and server actions, TypeScript | One codebase for pages, forms and the server side. Runs on Vercel, on any Node.js server, or as a static export. |
| Styling | Tailwind CSS 4 | |
| Translations | Own dictionaries in `src/i18n/dictionaries/{nl,fr,en}.ts`, routes `/nl`, `/fr`, `/en` | No extra library; course content is stored per language in the database. |
| Database | SQLite through libSQL, Drizzle ORM, migrations in `drizzle/` | The schema and migrations live in the repository. The same code works on a local file and on hosted Turso. |
| Validation | Zod | Every form is checked on the server. |
| CI | GitHub Actions (`ci.yml`): migrate, seed, typecheck, lint, build, static demo build | |
| Demo | GitHub Pages (`pages.yml`), rebuilt daily with the latest MCL calendar | Static export, nothing is saved. |

### Data model (`src/db/schema.ts`)

`categories` → `courses` → `offers` (one per provider per course) → `sessions` (dates, place, seats). `providers` own offers. `bookings` belong to a session and have `participants`. `quote_requests` and `provider_applications` hold the two lead forms.

Seats are reserved inside a database transaction (`src/app/actions.ts`), so two people can't take the last seat.

### How a page is served

Course, search and home pages are rendered on the server and cached. They are refreshed in the background every 5 minutes (`revalidate = 300`, 60 s on the booking page) and right after a booking. Most visits therefore don't touch the database at all, which keeps both the database bill and the response time low.

### The two builds

- **Live build** (`npm run build`): needs a server and the database.
- **Demo build** (`npm run build:demo`): static files only. Server actions are swapped for `src/lib/demo-actions.ts`, which save nothing.

## 3. Planned parts and where they fit

All of these stay inside the same Next.js app and the same database. No separate backend is needed for the MVP.

| Part | Approach | Notes |
| --- | --- | --- |
| **Accounts and login** (built) | Own code in `src/lib/auth.ts`: one-time e-mail links (30 minutes), sessions of 30 days in an HttpOnly cookie, only token hashes stored. Tables `users`, `login_tokens`, `user_sessions`. | Roles: `admin` (Upwise/MCL), `provider`, `company`; a user belongs to one provider or company. Every page and server action checks the role and ownership. Per-company or per-provider sub-roles can be added later. |
| **Portals** (built) | `/[lang]/provider`, `/[lang]/admin`, `/[lang]/account` (company), never cached. Actions in `src/app/portal-actions.ts`. | Subscription prices only appear in the provider portal (and not in the public static demo). |
| **Payments** | [Mollie](https://www.mollie.com/pricing) (Belgian methods, no monthly fee). The booking creates a payment, Mollie calls a webhook route `/api/mollie/webhook`, and the webhook marks the booking paid. | Bancontact 1.40% + €0.25, EU cards 1.80% + €0.25, iDEAL / Wero (BE) €0.39. For marketplace payouts to providers, ask Mollie about Mollie Connect for Platforms (price on request). |
| **Invoices** | Start with invoices from an accounting tool (for example via its API); later generate PDF invoices in the app. | Peppol e-invoicing is mandatory for B2B in Belgium since 1 January 2026, so an accounting tool that sends via Peppol saves a lot of work. |
| **E-mail** | A transactional e-mail service (for example [Brevo](https://help.brevo.com/hc/en-us/articles/208580669), French, free plan 300 mails a day with Brevo branding). Templates per language. | Keep your one.com mailbox for people; use the service only for automatic mails, with SPF and DKIM set in DNS. |
| **Quote flow** | Tables `quotes` (provider's answer to a `quote_request`) and a status on the request. Notify matching providers by e-mail. | |
| **Files** (certificates, provider logos) | S3-compatible object storage in the EU (for example Cloudflare R2 with EU jurisdiction, or Hetzner Object Storage). | Don't store files in the database. For now provider documents go to disk (`src/lib/files.ts`, `UPLOAD_DIR`), which works on one server but not on Vercel: switch that file to object storage before launch. |
| **Scheduled jobs** | MCL import, reminder mails, clean-up: GitHub Actions on a schedule or Vercel Cron calling a protected route. | |
| **Search** | Now filtered in the browser. Move to SQL queries (and SQLite full-text search) once the catalogue passes a few thousand sessions. | |
| **Monitoring** | Error tracking (for example Sentry's free plan) and a free uptime check on the home page and the webhook route. | |

### Rules that keep it reliable

1. **Migrations only through `drizzle/`**, applied by CI before a deploy. Never edit the production database by hand.
2. **Money and seats in transactions.** A booking is `pending` until Mollie's webhook says `paid`; a job releases unpaid seats after 30 minutes.
3. **Webhooks are idempotent.** Mollie may call twice; the handler checks the payment status with Mollie's API and updates once.
4. **Secrets only in the host's environment variables**, never in the repository.
5. **Preview deployments for every pull request** against a separate test database, never the production one.
6. **Two backups**: the provider's own (point-in-time restore) plus a nightly export to storage you control (see section 6).

## 4. Hosting options compared

Upwise is a commercial site (it takes commission), so a free plan is only usable if its terms allow commercial use.

### App hosting (runs Next.js)

| Option | Free plan | Paid start | Commercial use on free | EU | Fit for this code |
| --- | --- | --- | --- | --- | --- |
| [Vercel](https://vercel.com/pricing) | Hobby: 1M function calls, 100 GB transfer, 4 h active CPU a month; paused when over | Pro $20/month incl. $20 usage, spend cap available | **No.** Terms: Hobby is "only for your personal or non-commercial use" ([terms](https://vercel.com/legal/terms), section 4) | Functions can run in Frankfurt (`fra1`); company is US-based, DPA available | Best: made by the Next.js team, caching works as-is, zero config |
| [Netlify](https://www.netlify.com/pricing/) | 300 credits/month, hard limit, 1 GB transfer = 20 credits | Personal $9, Pro $20 | Not restricted on the pricing page; check the terms | AWS region selectable on Pro | Good: Next.js adapter, small differences in caching |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/) | 100,000 requests/day, 10 ms CPU per request | $5/month: 10M requests, 30M CPU-ms | Allowed | Global edge; data location settings on paid plans | Possible with the OpenNext adapter, but needs the libSQL web client and a cache setup; 10 ms CPU is tight for server rendering |
| [Fly.io](https://docs.fly.io/about/pricing) | $5 usage a month once a card is added; 3 machines, 5 GB volumes | Pay per use: shared-cpu-1x 512 MB about $3.69, 1 GB about $6.70 a month (US prices, EU slightly higher); volumes $0.15/GB | Allowed (it's paid usage) | Amsterdam, Frankfurt, Paris | Good: runs `next start` in a container; SQLite file on a volume possible |
| [Hetzner Cloud](https://www.hetzner.com/cloud/) VPS | None | Regular Performance from €5.49/month; backups from about €1.10/month (the cheaper Cost-Optimized line showed "unavailable" on 18 Dec 2026) | Allowed | German company, data centres in Germany and Finland | Good: `next start` behind Caddy, or Coolify (free, open source) for Vercel-like deploys. You maintain the server. |
| one.com web hosting (you already have it) | | | | | **Not suitable for the app**: it runs PHP and MariaDB, not a Node.js server. Keep one.com for the domain and e-mail. |

### Database (libSQL / SQLite, no code change)

| Option | Free | Paid | Backups | EU |
| --- | --- | --- | --- | --- |
| [Turso](https://turso.tech/pricing) | 5 GB, 500M rows read, 10M rows written a month, 100 databases | Developer $4.99/month (9 GB, 25M writes); Scaler $24.92/month (24 GB, 100M writes) (yearly billing) | Point-in-time restore: 1 day free, 10 days Developer, 30 days Scaler | AWS Ireland (`aws-eu-west-1`) |
| SQLite file on a VPS or Fly volume | Included in the server | | Your own: Hetzner/Fly snapshots plus Litestream streaming to object storage | Where the server is |
| [Supabase](https://supabase.com/pricing) (for comparison) | 500 MB, paused after a week without activity, no backups | Pro $25/month, daily backups 7 days | | Frankfurt, Paris, Ireland, Stockholm |

Supabase is Postgres, so it would mean switching Drizzle to Postgres and rewriting the migrations. It's listed only because it came up; it isn't needed.

The Upwise data is small. Even with thousands of courses and bookings it will stay well under 1 GB, and because pages are cached, reads stay far below the free Turso limits.

## 5. Recommended path

The code doesn't change between steps, only environment variables and DNS.

### Step 0: Demo (now) — €0

GitHub Pages, as today. Good for showing the idea to providers and investors. Nothing is saved.

### Step 1: Closed pilot — €0

For a test with a handful of friendly providers and companies, before Upwise earns money.

- App on **Vercel Hobby**, functions region `fra1` (Frankfurt). Turn on Vercel Authentication so only invited testers can open it.
- Database on **Turso Free** in `aws-eu-west-1` (Ireland), 1 day point-in-time restore.
- Nightly export of the database to a private place (see section 6).
- Domain: a subdomain such as `pilot.upwise.be` pointed at Vercel with a CNAME record at one.com.
- Mollie in test mode, e-mail on Brevo's free plan.

Why it's fine here: no commission is charged yet, so it isn't commercial use. Move to step 2 before the first real paid booking.

### Step 2: Public launch — about €25 a month

- **Vercel Pro** ($20/month, includes $20 of usage). Set a spend cap (for example $50) so a traffic spike can't cause a surprise bill.
- **Turso Developer** ($4.99/month): 10 days of point-in-time restore.
- `upwise.be` and `www.upwise.be` pointed at Vercel from one.com; e-mail stays at one.com.
- Mollie live (no monthly fee, per-transaction costs as above).
- Uptime check and error tracking on free plans.

This is the most reliable setup for the least work: no servers to patch, automatic HTTPS, preview deployments, and rollback to any earlier deploy in one click.

### Step 3: Growth — about €50–100 a month

Only when the numbers ask for it:

- **Turso Scaler** ($24.92/month) for 30 days of point-in-time restore and more writes.
- Vercel usage above the included $20, paid as you go.
- Paid e-mail plan (removes Brevo branding, higher volume).
- If one EU-only provider becomes a requirement (for example a large customer asks), see the alternative below.

### Alternative path: one EU server — about €7–12 a month

If you prefer a fixed monthly price and everything with a European company:

- **Hetzner Cloud** server in Germany (from €5.49/month) plus Hetzner backups (from about €1.10/month).
- **Coolify** on the server: deploys from GitHub on every push, HTTPS, environment variables, like a small self-hosted Vercel.
- SQLite file on the server's disk (`DATABASE_URL=file:/data/upwise.db`), with **Litestream** streaming every change to Hetzner Object Storage or R2.
- Trade-off: one server is one point of failure, and you are responsible for updates and security patches. Plan a few hours a month.

You can move between the two paths at any time: export the Turso database to a file (or the other way round) and change `DATABASE_URL`.

### Not recommended

- **one.com hosting for the app**: no Node.js.
- **Cloudflare Workers free plan** for the live app: commercial use is allowed, but the 10 ms CPU limit and the extra adapter work don't pay off at this stage. Cloudflare's free DNS and CDN can still be used in front of any option later.
- **Supabase**: means changing the database engine for no gain now.

## 6. Data, GDPR and backups

**Where data lives**

| Data | Step 1–2 | Alternative path |
| --- | --- | --- |
| Database (bookings, participants, companies) | Turso, AWS Ireland | Hetzner, Germany |
| App servers (process requests, don't store data) | Vercel, Frankfurt (`fra1`) | Hetzner, Germany |
| E-mail sending | Brevo, France | Brevo, France |
| Payments | Mollie, Netherlands | Mollie, Netherlands |
| Domain and mailboxes | one.com, Denmark | one.com, Denmark |

Vercel and Turso are US companies with EU data centres. Sign their data processing agreements and list them as sub-processors in the privacy policy. Vercel's region must be set to `fra1`; the default is in the US.

**GDPR checklist before launch**

- Privacy policy and cookie notice in NL, FR, EN (only functional cookies today: the language cookie).
- Data processing agreements with every provider above.
- A retention rule: for example, delete participant names 2 years after the course unless a certificate needs them longer.
- A way to export and delete a person's data on request (admin portal).

**Backups (two independent copies)**

1. The database provider's point-in-time restore (Turso) or server snapshots (Hetzner).
2. A nightly GitHub Actions job that dumps the database to SQL, encrypts it, and uploads it to EU object storage you control, keeping 30 days. Don't store unencrypted dumps in a GitHub repository: they contain personal data.

Test a restore once a quarter into a test database.

## 7. Domain and e-mail with one.com

Keep the domain and mailboxes at one.com and only change the web records in one.com's DNS settings:

| Record | Points to | Purpose |
| --- | --- | --- |
| `A` for `upwise.be` | the IP the host gives you (Vercel shows it when you add the domain) | the site |
| `CNAME` for `www` | the host's target (for Vercel: the value shown in the dashboard) | the site |
| `MX` | unchanged (one.com) | your mailboxes keep working |
| `TXT` (SPF) and `CNAME`/`TXT` (DKIM) | values from the e-mail service | automatic mails don't land in spam |

Don't move the nameservers away from one.com unless you also move the mail records, or e-mail stops.

## 8. Environments

| Environment | Where | Database |
| --- | --- | --- |
| Local | `npm run dev` | `file:./data/upwise.db` |
| Preview (per pull request) | Vercel preview URL | Turso database `upwise-preview` with seed data |
| Production | `upwise.be` | Turso database `upwise-prod` |
| Demo | GitHub Pages | none (seed data baked in at build time) |

Environment variables: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, and later `MOLLIE_API_KEY`, `EMAIL_API_KEY`, `AUTH_SECRET`, storage keys.

## 9. Decisions to make

1. **Path:** managed (Vercel + Turso, about €25/month at launch, least work) or one EU server (Hetzner + Coolify, about €10/month, more work). The managed path is recommended for reliability with a small team.
2. **When to move from pilot to launch**, which is also when the paid plans start.
3. **Payments:** Mollie with Upwise collecting and paying out providers (needs Mollie Connect and a check with an accountant), or providers invoicing customers directly and Upwise invoicing commission.
4. **Accounting tool** with Peppol for invoices.
