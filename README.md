# SAR Logistics | Sales, operations and enquiries

**Suraj Mundhada** · AI Product Engineer Intern take-home assignment

[Open the dashboard](https://sar-logistics-dashboard-phi.vercel.app/) · [Data decisions](DECISIONS.md) · [AI usage log](AI_LOG.md) · [Release checklist](RELEASE.md)

The dashboard helps a zonal head answer three questions before a weekly review. How profitable were shipments? Which branches need attention? Which figures still need confirmation? Salespeople have a separate workspace for enquiries and follow-ups.

## Two-minute walkthrough

**No account needed.** [Open the report](https://sar-logistics-dashboard-phi.vercel.app/review.html) or [try the CRM](https://sar-logistics-dashboard-phi.vercel.app/enquiries.html). The report uses the fictional assessment figures with aliases for customers, salespeople and jobs. The CRM uses separate sample records. Enter fictional details only. Changes persist in this browser.

[Staff sign-in](https://sar-logistics-dashboard-phi.vercel.app/?signin=1) opens the database-backed workspace for provisioned accounts. The role rules below apply there. The public report is a static export with inspectable job-level financial data. It is suitable only for this fictional exercise.

| View | What to try |
| --- | --- |
| [Overview](https://sar-logistics-dashboard-phi.vercel.app/review.html#overview) | Choose September. The job count falls from 1,328 to 480. Reset to see all three months. |
| Performance and Branches | Compare zones by revenue, switch to gross profit, then check branch margins and payment times. |
| Salespeople | Rank by gross profit to see whether the revenue leaders also contribute the most profit. |
| Exceptions | Inspect 200 distinct jobs. A shipment can have multiple flags, so category counts overlap. |
| [Data quality](https://sar-logistics-dashboard-phi.vercel.app/review.html#data) | Trace totals back to source rows and see which records need branch confirmation. This page covers the full authorized scope regardless of dashboard filters. |
| Sales workspace | In the sandbox, create a sample enquiry due today. Move it to **Quoted**, refresh the page. Mark it **Won** to clear the reminder. |

## What the numbers mean

**September–November 2026** · All zones · INR · Invoice age measured on **15 December 2026**

| Revenue | Gross profit (GP) | Gross margin | Eligible jobs | Average payment time |
| ---: | ---: | ---: | ---: | ---: |
| ₹34.39 Cr | ₹5.24 Cr | 15.23% | 1,328 | 42.97 days |

GP equals revenue minus cost. Gross margin divides total GP by total revenue. The payment average uses 18,650 calendar days across 434 paid invoices.

**The first follow-up is collections.** 171 jobs have an invoice over 60 days old and no recorded payment. They account for ₹4.64 Cr of recorded revenue. The file has no outstanding balances or payment terms, so finance needs to verify what is actually owed.

| Cleaning stage | Rows | Revenue (INR) | Gross profit (INR) |
| --- | ---: | ---: | ---: |
| Source, including duplicates | 1,530 | 37,56,74,798.33 | 5,37,90,317.52 |
| Eligible for reporting | 1,328 | 34,38,65,037.64 | 5,23,53,525.08 |
| Change | −202 | −3,18,09,760.69 | −14,36,792.44 |

The 202 removals from the KPI calculation comprise 30 duplicate copies, 115 cancellations, 48 date holds, four extreme margins and five extreme costs. The source comparison includes provisional currency conversions for unresolved dates.

I kept 15 plausible losses and 18 delivered jobs without invoice dates visible to operations. Removing these would hide pricing or billing problems. The [decision record](DECISIONS.md) explains the thresholds, booking-date exchange rates and exceptions.

## Access and architecture

Supabase Auth identifies the user. Next.js verifies the session and queries PostgreSQL with that user's credentials. Database policies and functions restrict rows and fields before they reach the browser.

| Role | Shipment visibility | Enquiries |
| --- | --- | --- |
| Leadership | All zones and financial metrics | None |
| Zonal head | Assigned zone only | None |
| Branch manager | Assigned branch only | None |
| Salesperson | Verified own jobs, revenue, shipment status, invoice and payment dates | Own records only |

A salesperson can use the CRM even if no shipments have been verified for them. Name matching is useful for reporting but cannot establish ownership. Sales responses omit cost, GP and margin fields.

The signed-in CRM stores enquiries in PostgreSQL. **New** and **Quoted** records appear in follow-ups when due today or overdue, using the current date in India. **Won** and **Lost** close the reminder. The historical dashboard date never controls live reminders.

## Run locally

Use Node.js 24, npm, Python 3.11+ and a fresh Supabase development project. Run commands from the repository root.

### 1. Check permissions without shipment data

```sh
npm ci
npm test
```

This runs the database tests in PGlite with synthetic users. No Supabase credentials are required for this step.

### 2. Reproduce the assignment snapshot

Save the supplied CSV as `private/shipments.csv`. Keep the CSV, generated SQL, HTML fixtures and credentials outside Git.

```sh
mkdir -p private
cp scripts/sar-fx-2026-09-to-11.json private/
(cd private && python3 ../scripts/audit.py && python3 ../scripts/export.py)
node tests/check.mjs --snapshot
python3 scripts/release.py
```

To regenerate the public report after running the snapshot test, use `python3 build-review.py`. It checks totals and replaces identifiers before writing the two public pages. Only run this export for the approved fictional dataset. Never publish a production export.

The snapshot test imports twice and checks 48 financial comparisons. The importer targets this fixed dataset. Use a fresh database for a changed snapshot.

### 3. Configure Supabase and start the app

Disable public sign-ups and keep the `sar` schema outside the exposed API schemas. In a fresh project, run `01-schema.sql`, `02-snapshot.sql` and `03-check.sql` from `private/setup/` in order. These files already include the migrations and import. Compare the result with the totals above.

Create confirmed Auth accounts. Replace the placeholders below with the Auth user IDs and a verified salesperson ID. Only run the shipment update after confirming the assignment.

```sql
insert into sar.profiles(uid,role,active) values ('<leadership-auth-uuid>','leadership',true);
insert into sar.profiles(uid,role,rep,active) values ('<sales-auth-uuid>','sales','<verified-rep-uuid>',true);
update sar.shipments set owner_verified=true
where job='<verified-job>' and rep='<verified-rep-uuid>';
```

Set these values in `.env.local`. Use the publishable key and the exact origin without a trailing slash.

```text
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
APP_ORIGIN=http://localhost:3000
```

Run `npm run dev` and open [localhost:3000](http://localhost:3000). For deployment, set `APP_ORIGIN` to the HTTPS site origin. See the [release checklist](RELEASE.md).

### 4. Verify the build and interface

```sh
npm run build
node tests/smoke.mjs
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
```

The smoke test starts a local production server. Browser tests use the private fixtures from step 2. Set `CHROME` to use an existing Chromium executable.

Hosted checks covered leadership totals, sales field restrictions, enquiry persistence and access revocation. Zone, branch and two-salesperson isolation were tested locally.

## What I would do with another week

1. Add hosted tests for cross-zone access and two salespeople, plus session refresh, revocation and login throttling. Keep active-profile checks if Google sign-in is added.
2. Give branches a correction workflow with an audit trail. Recalculate only after finance confirms disputed amounts.
3. Move aggregation into SQL and paginate shipment and enquiry lists. The current browser receives one authorized management snapshot and CRM reads depend on the configured API row limit. Benchmark both paths with a larger dataset.
