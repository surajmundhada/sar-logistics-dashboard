# AI usage log · SAR Logistics

**AI use during analysis and implementation**

Suraj Mundhada used ChatGPT and Codex for assignment interpretation, Python checks on the shipment CSV, FX research and evaluation of business rules. The assistant ran the calculations. Suraj challenged assumptions and approved the policies in DECISIONS.md. Codex also wrote the application, migration and tests. Claude was not used. The Supabase import was verified. Hosted leadership and sales checks passed. Zone, branch and two-salesperson isolation were tested locally only.

## Five prompts from the discussion

The quotes preserve the original wording. Each is followed by its context and outcome.

1. **Currency conversion** — “why dont we use current rates or currency exchange rates for usd and aed”  
   Suraj questioned placeholder FX rates. After comparing current and historical rates, he chose booking-date reference rates to keep historical results reproducible.
2. **Duplicate handling** — “if we have a duplicate job its mostly an accident so i think we should delete them if everything like each column is same”  
   Suraj defined equality across all 16 columns. This removed 30 extra copies without altering the source.
3. **Auditability** — “why mark date as missing i would say let be date but mark for review make a column and add yes there and which are not marked for review of that only we would do total”  
   Suraj proposed retaining original values, a review flag and a separate population for primary KPIs. The discussion later distinguished unreliable data from operational exceptions.
4. **Implementation** — “nah bro you write the code and all i dont wanna use claude nor do i have it”  
   Codex implemented the Next.js routes, scoped Supabase queries, importer, report and CRM. The first production build rejected the generic object for enquiry creation. Explicit fields fixed the type error.
5. **Profitability** — “explain this in detail so we incurred loss here right so we could make a additional column of loss/profit in a particular but why would we do a loss make a trade in loss?”  
   Suraj proposed a per-job profit/loss field and questioned the business explanation. The follow-up analysis separated plausible negative margins from extreme cost anomalies.

## Two AI errors and how they surfaced

### 1. The first date parser assumed day-first input throughout

The assistant's initial Python check failed on `09/19/2026`. The parser treated 19 as a month. The failure exposed mixed formats. The revised approach evaluates both calendar interpretations, records the inference and keeps unresolved dates for review. One test case is `09/10/2026` on SAR26230, where a 16 September invoice supports 10 September over 9 October.

### 2. The first loss recommendation treated all 20 losses alike

The assistant initially recommended retaining all 20 negative-margin jobs. A row-level calculation requested by Suraj showed five costs accounting for ₹1,03,78,600 of ₹1,10,70,310 in recorded losses. The five margins were below −660%. The cost distribution independently flagged the same five. The revised policy preserves the amounts, routes five to verification and retains 15 losses in primary KPIs. Dividing by ten was a diagnostic experiment only.

## Applicant-led design decisions

Suraj requested private shipment data and explicit access boundaries for each role. He narrowed salesperson access to their own revenue, shipment status, payment information and enquiries because margins reveal internal profitability. He approved four roles and aggregate-only comparisons outside a zonal head’s territory. The implementation uses Supabase Auth, database row policies and field restrictions. Local role tests passed. The hosted checks below cover leadership and sales.

Suraj also requested a simple, organized implementation with SDLC checkpoints and SOLID principles. DECISIONS.md records the planned workflow. No implementation or test outcome is implied by these decisions.

Suraj approved the nine-table schema and asked how it would scale. The assistant proposed repeatable imports, scoped database aggregation, pagination and performance checks. A private two-page leadership mockup uses the audited aggregate figures. No live database or load test was involved.

## Leadership preview check

Suraj requested a collapsible sidebar, clearer charts and distinct KPI cards. During browser review, the assistant caught a display error. Floating point formatting showed ₹41,10,500 as ₹41.10 L. The preview now rounds from integer paise before formatting and the browser test checked ₹41.11 L. The 47 single-filter benchmark comparisons passed. This is a local design prototype without authentication.


## Application checks

Local PGlite tests with simulated identities checked permissions, repeated imports and 48 financial controls. Chromium checked the generated dashboard, login and sales screens. See the production checks below for subsequent live testing. Suraj requested bold filters and removal of both header badges.

Suraj requested Google sign-in as a future enhancement. It is documented in the README and is not enabled.

## Hosted database verification

Codex applied the schema in Supabase and verified row-level security on all nine tables. The anonymous role lacked table SELECT and dashboard execution privileges. Supabase rejected the full import due to the SQL editor size limit. Codex split it at an existing INSERT boundary after 800 jobs and committed two batches. A fresh query confirmed 1,500 unique jobs, 1,328 eligible jobs, 434 payment intervals and 200 eligible exceptions out of 209 overall. Codex disabled public registration and verified that anonymous sign-in was off. No reviewer credentials were shared.

## Production browser checks

Suraj approved temporary leadership and sales accounts. The first real browser login failed with “Invalid origin”. The original no-referrer policy could suppress the Origin header on form submissions. Codex switched to same-origin, retained exact server origin validation and tested the redeployed form. Both roles signed in successfully. Leadership matched the five KPIs and Part B reconciliation. Sales displayed one temporarily verified shipment without costs or profit indicators. A synthetic enquiry progressed from New to Quoted, persisted across logout and moved out of follow-ups when marked Won. Codex removed the synthetic row, restored original shipment visibility and deactivated both profiles. The sales session lost access on reload and leadership could no longer open the dashboard. No reviewer credentials were distributed.

## Navigation review

Suraj spotted a cramped ranking button, an unexplained GP label and a data quality report running into sales results. Codex moved the ranking control into the header, spelled out gross profit and split the workspace into linked views. Local Chromium tests covered navigation, filter preservation, both themes and mobile widths. All 48 financial reconciliations passed.
