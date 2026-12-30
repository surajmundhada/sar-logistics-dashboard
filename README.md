# SAR • Sales and operations

Next.js App Router with TypeScript route handlers, server-rendered HTML, browser JavaScript and Supabase Auth/PostgreSQL. Python handles the one-off snapshot. Use a private repository. Never publish private/, the raw source, rendered leadership HTML or login credentials.

## Local setup

Use Node 24, npm, Python 3.11+ and a fresh Supabase development project. Run the following from the repository root. Put the supplied dataset at private/shipments.csv. The dataset is deliberately excluded from Git.

```sh
npm ci
npm test
mkdir -p private
cp scripts/sar-fx-2026-09-to-11.json private/
(cd private && python3 ../scripts/audit.py && python3 ../scripts/export.py)
node tests/check.mjs --snapshot
npm run build
```

The first test uses synthetic accounts in PGlite. The snapshot test also imports twice, reconciles the controls and renders private HTML fixtures. For optional browser checks install Python Playwright and Chromium, then run `python3 tests/browser.py`. CHROME may point at an existing Chromium executable. These fixtures contain private records. Never host them.

## Hosted configuration

1. Disable public registration. Apply both SQL migrations in filename order, then run private/load.sql through a trusted SQL connection with stop-on-error enabled. Keep the sar schema outside exposed API schemas. Never apply the test harness to Supabase.
2. Create separate confirmed reviewer accounts in Auth. Use the actual Auth UUID and explicitly verified salesperson UUID. An admin may run the following statements after replacing the placeholders. Confirm ownership manually before enabling any shipment in the sales view. Do not infer access from normalized names.

```sql
insert into sar.profiles(uid,role,active) values ('<leadership-auth-uuid>','leadership',true);
insert into sar.profiles(uid,role,rep,active) values ('<sales-auth-uuid>','sales','<verified-rep-uuid>',true);
update sar.shipments set owner_verified=true
where job='<verified-job>' and rep='<verified-rep-uuid>';
```

3. Set server environment variables in .env.local. Use the project URL, its publishable key and the exact app origin without a trailing slash. No service key is needed.

```text
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
APP_ORIGIN=http://localhost:3000
```

4. Run `npm run dev` and open http://localhost:3000 or use `npm start` after a build. For release use a private Git repository and a Next.js Node host with HTTPS. Set APP_ORIGIN to the final HTTPS origin. Verify the signed-out page, all four roles, two sales users, sign-out, reopening a saved enquiry and direct API restrictions before sharing temporary credentials separately. Revoke reviewer profiles after evaluation.

## How to review

Leadership sees all branches. A zonal head or branch manager sees only their own scope. Use six filters, compare branches, switch ranking between revenue and GP and inspect the exception list. Data quality stays fixed to the full authorized scope. It includes example job references, row numbers, actions, reconciliation and branch follow-up. DECISIONS.md explains the approved policies.

The sales account can create an enquiry, change its stage and follow-up date, and see verified shipments without costs or margin signals. New and Quoted count toward reminders, computed on page load in India time. PostgreSQL stores changes between visits. Enquiries are owner-only, including at the database boundary. Managers cannot read another person's enquiries in this release. Fixed comparison totals outside the assigned zone are deferred.

## Decisions and limits

- Use the frozen historical FBIL snapshot for reproducibility. Reconciliation estimates unresolved FX using day-first dates. Such jobs stay out of KPIs. Revenue is recorded value, not cash received. Over 60 days uses invoice age on 15 December 2026. The source has no contractual due dates.
- The application verifies the access token server-side, uses a session-specific client and checks write origins. The HTTP-only cookie expires with the access token. Signing out clears the local cookie. Re-login is required at expiry. RLS and explicit projections protect the data independently of UI controls.
- The importer targets only this snapshot. It validates rows, batches SQL in a transaction and ignores existing keys on identical reruns. It is not a correction or incremental sync mechanism. Use a fresh project for a changed snapshot.
- The dashboard sends authorized management jobs in one payload. CRM reads use the configured PostgREST row limit. At larger volumes move aggregation to SQL, paginate details, add audited correction staging, benchmark queries and test concurrent updates.
- With another week add hosted integration tests, session refresh and revocation, login throttling, CSP nonces, audit logs and role-specific reporting approved by the data owner. Verify logo use before public release. The full data must never appear in static assets.

AI_LOG.md records the tools, five requests and concrete mistakes. The optional Git bundle preserves local implementation history. Clone it with `git clone history/sar-core.bundle sar-review`. Keep private inputs outside tracked files.

## Future improvement • Sign in with Google

Add Google sign-in through Supabase Auth alongside email and password. Only invited staff with an active profile should gain access. The existing role and assignment checks must still apply. Test account linking, disabled profiles and access revocation before rollout.

## Local test result

The production build passed. After building, run `node tests/smoke.mjs` to repeat signed-out HTTP checks on loopback. Local checks passed for private file isolation, unauthorized writes, database role boundaries, repeated import and 48 financial comparisons. Desktop and mobile rendering checks passed on generated fixtures. Supabase database totals and registration settings were verified separately. Hosted leadership and sales checks passed. Zone, branch and two-salesperson isolation were tested locally only.

## Part B data quality report

Open Data quality as leadership for the full report or as a manager for the assigned scope. The report shows examples by job and CSV row, the action and reason, and a branch review queue. Counts of findings overlap. The following reconciliation counts each exclusion once.

| Stage | Rows | Revenue in INR | Gross profit in INR |
| --- | ---: | ---: | ---: |
| Source including duplicates | 1,530 | 375,674,798.33 | 53,790,317.52 |
| Eligible | 1,328 | 343,865,037.64 | 52,353,525.08 |
| Change | −202 | −31,809,760.69 | −1,436,792.44 |

The source comparison includes provisional FX estimates for unresolved dates. The audit removes 30 exact duplicate copies, excludes 115 cancellations and holds 48 date issues, four extreme margins and five extreme costs for review. It retains 15 plausible losses. See DECISIONS.md for thresholds. The local audit writes private/jobs.csv, private/duplicates.csv, private/bridge.csv and private/expected.csv. Keep these files outside Git.

## Production verification

The [hosted sign-in page](https://sar-logistics-dashboard-phi.vercel.app/) requires an active role. Temporary test access has ended. The browser checks covered leadership KPIs, sales scope, CRM persistence, follow-up completion and access revocation. For the remaining checks see RELEASE.md. The exact APP_ORIGIN must match the deployed HTTPS domain. Keep Referrer-Policy set to same-origin so browser form submissions supply their origin.
