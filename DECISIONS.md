# SAR Logistics · Design decisions

Suraj Mundhada approved decisions 001–011 during planning. The figures below are checks against the supplied shipment CSV. The application and database policies are implemented. Hosted leadership and sales checks passed. Zone, branch and two-salesperson isolation were tested locally only.

## Approved rules

| ID | Decision | Reason and check |
|---|---|---|
| 001 | Convert both revenue and cost using historical FBIL reference rates via Frankfurter on the resolved booking date. Use the latest earlier published rate when needed. Round each amount half up to paise before calculating GP. | Suraj challenged placeholder rates. Booking date is an assumption. Preserve input currency, amounts, rate and rate date. Flag unresolved FX. |
| 002 | Compare all 16 original fields before normalization. Retain one copy of identical rows. Flag conflicting job references separately. | Suraj chose full-row matching. Removing 30 identical copies leaves 1,500 jobs. |
| 003 | Preserve raw dates. Consider both formats, prefer the sole candidate within the inferred September–November 2026 window and use invoice order if necessary. Keep the reason for each inference. | Suraj proposed needs_review and review_reason. Exclude 41 unresolved non-cancelled jobs and seven chronology conflicts from primary KPIs. Keep all original rows available. |
| 004 | Exclude 115 cancellations from primary KPIs. Flag the 10 carrying financial values for branch confirmation. | These show ₹23,54,200 revenue with no invoice or payment dates. No automatic write-off. |
| 005 | Flag GP margins above Q3 + 3 × IQR of margins across all 1,385 non-cancelled jobs before dashboard filters. Hold the four extreme jobs out of primary KPIs. | Threshold approximately 52.61%. Preserve figures for verification. No automatic decimal correction. |
| 006 | Normalize casing and whitespace. Map Rahul S to Rahul Sharma and Priya N to Priya Nair only in Mumbai. | Inferred aliases reduce 30 labels to 24 likely owners. Retain the original label. |
| 007 | Assign the six Pune–North rows to West using the branch mapping. | Suraj confirmed Pune belongs in West. The other 127 Pune jobs use West. Company totals stay unchanged. |
| 008 | Hold jobs with INR cost above Q3 + 3 × IQR of cost and GP margin below −100%. Compute this threshold on the 1,333 eligible jobs after prior exclusions. | Five exceed both criteria at a cost threshold of ₹9,50,170. Retain the other 15 losses of ₹6,91,710. Separate delivered losses from open estimates. |
| 009 | Treat delivered jobs without invoice dates as business exceptions. Keep otherwise eligible recorded revenue and GP. Exclude from payment-time and invoice-age metrics. | All 18 qualify. ₹41,10,500 is potentially unbilled. Missing dates cannot establish whether an invoice was issued. |

## Dashboard behaviour

Keep the original data intact. Track all review reasons and business exceptions separately. Suraj proposed per-job profitability. Use profit, loss or break-even for eligible jobs and show cancelled or under review where applicable. Loss amount is max(cost − revenue, 0). Use a billing status to distinguish paid, invoiced unpaid, delivered without invoice, pending invoice and cancelled. Show potential unbilled revenue with branch, salesperson and customer follow-up details.

Compute quartiles with inclusive linear interpolation. Keep thresholds independent of user filters. Gross margin is total GP divided by total recorded revenue.

## Reconciliation

1,530 rows − 30 duplicate copies − 115 cancellations − 48 date holds − 4 extreme margins − 5 extreme costs = 1,328 eligible jobs.

Recorded revenue ₹34,38,65,037.64 less cost ₹29,15,11,512.56 gives GP ₹5,23,53,525.08 and GP margin 15.23%. The 434 eligible paid jobs cover 18,650 invoice-to-payment days, averaging 42.97 days.

## 010 · Approved · Invoice age at 15 December 2026

Show 15 December 2026 as the fixed reporting date inferred from the data, the latest recorded invoice or payment. Use invoice age strictly greater than 60 calendar days with no recorded payment. Of 768 eligible invoiced jobs without payment dates, 171 have invoices dated before 16 October. Nine are exactly 60 days old and excluded from that count. Recorded job revenue for the 171 is ₹4,63,78,750.49. Outstanding balances and contractual due dates are unavailable. Keep the four additional affected jobs under review visible separately. Use the actual current date for live CRM reminders.

## 011 · Approved · Private access and four roles

Suraj chose to limit salespeople to their own revenue, shipment status, payment information and enquiries. Cost or margin information could expose internal pricing. The following is the approved design. Local scope tests passed. Hosted leadership and sales checks passed. Zone, branch and two-salesperson isolation were tested locally only.

| Role | Shipment and analytics access | Enquiries |
|---|---|---|
| Leadership | Company-wide details, rankings, profitability, exceptions and data quality | All |
| Zonal head | Own zone details and financials. Company comparisons limited to zone aggregates without drill-down outside the assigned zone | Own zone |
| Branch manager | Own branch details, financials, rankings, exceptions and data quality | Own branch |
| Salesperson | Own job reference, revenue, shipment status, invoicing and payment information. Allow own unpaid and missing-invoice alerts | Create and manage own only |

Management enquiry visibility does not imply editing another owner's records. Default to denying unspecified actions. An evaluator can review all assignment features with a scoped leadership account and create test enquiries as a salesperson. Account administration is separate.

- Use Supabase Auth, protected Next.js server routes and PostgreSQL row-level security. Provision accounts privately, disable public sign-up and derive scope from trusted assignments. Do not rely on inferred aliases to grant access.
- Enforce row scope and allowed fields before returning data. Keep raw tables inaccessible to sales clients. Exclude cost, GP, margin, profit/loss labels, review reasons, rankings and data-quality reports from sales responses, exports, filters and tooltips. Avoid lists or counts that reveal margin-based exclusion. Restrict cross-zone aggregates to a fixed summary with no identifying filters.
- Keep source data, audit outputs and credentials private. Use a private repository, a public sign-in page and temporary reviewer credentials delivered privately. No deployment, account creation or credential sharing has occurred.
- Acceptance tests must cover signed-out access, wrong owner, cross-branch and cross-zone requests, attempted owner changes, role changes, direct database access, hidden financial fields and cached responses across sessions. Confirm authorized flows too.

## 012 · Engineering direction · Simple code, SDLC and SOLID

Suraj requested simple, organized code. Keep one application. Use small functions and introduce abstractions only when a real boundary or change calls for them.

1. Requirements — map Parts A–C and privacy constraints to acceptance checks. Keep the 10 data rules and expected numbers as regression fixtures.
2. Design — agree on data ownership, access scope and UI before building. Record rationale, alternatives and assumptions here.
3. Implementation — work in small, reviewable commits. Separate ingestion, calculations, authorization, persistence and presentation. Keep business rules out of UI components.
4. Verification — test rules, reconcile all six filter dimensions, test role boundaries and verify CRM persistence, live reminders and production build. Record actual results only.
5. Release — verify login and permissions in the deployed environment, check for exposed data and secrets, then obtain approval before sharing.
6. Maintenance — record unresolved issues, next-week improvements and reviewer access expiry. Repeat tests after changes.

Apply SOLID through focused modules (single responsibility), independent exception rules (open/closed), consistent behavior across test and real data adapters (substitution), narrow role-specific response types (interface segregation), and calculations that accept data without depending on Supabase (dependency inversion). Avoid unused layers.

Next design review — confirm the schema, owner identity mapping and access policies before application code.

## 013 · Approved · Database design

Next.js, Supabase Auth and PostgreSQL. Nine application tables: profiles, zones, branches, salespeople, shipments, shipment_financials, shipment_issues, fx_rates and enquiries. The profile references auth.users. Each shipment retains the booking branch and owner ID. Private financial details use a one-to-one job reference. Multiple issue rows per job allow overlap. Use decimal arithmetic and NUMERIC for money. Keep private source and audit evidence outside public assets. The private TypeScript importer must reconcile the ten approved rules before release.

## Scalability · Requested by Suraj · Proposed implementation

- Use one application and one database. Import in batches into private staging. Validate IDs, dates, totals and duplicate handling before committing an all-or-nothing change. Rerunning the same input must leave rows and issues unchanged. Version the FX inputs, snapshot date and thresholds with each report so history remains reproducible.
- Store the booking branch on each shipment. A staff transfer must not rewrite historical branch figures. Verify assignment changes separately from name normalization. The current file has 24 normalized owners, each linked to one branch.
- Scope queries before aggregation. Use database totals and stable paginated lists. Count distinct jobs for exceptions. Start with indexes for branch/date, salesperson/date, job/issue and enquiry owner/follow-up date. Review actual query plans before adding indexes or summaries.
- Test realistic larger synthetic datasets with concurrent roles. Compare correctness, import time and report latency. No capacity or speed claim until tested. Never share cached private results across scopes.
- The dashboard mockup is a design preview. The deployed application supersedes the mockup. Load testing remains pending.

## Dashboard preview refinements

Suraj requested the official SAR logo and removal of the calendar and snapshot label from the header. Codex embedded the logo and compact icon in the offline preview and moved the 15 December 2026 invoice ageing cutoff to Data Quality. The calculation is unchanged. Preview checks covered light and dark themes, mobile layout and filters.

## Current implementation • supersedes earlier planning status

Suraj chose Codex and removed the header badges. Light-mode filters are bold. The approved nine tables, RLS, sign-in flow, analytics and CRM now have source code. Hosted leadership and sales checks passed. Zone, branch and two-salesperson isolation were tested locally only. The Python audit is also the importer to avoid a second implementation of decimal and date logic. For this fixed snapshot the server receives a scoped JSON result and the browser computes management aggregates in integer paise. The proposed server aggregation, load tests, management enquiry access and out-of-scope zone summaries are deferred. Sales access uses verified assignments only. The data quality report explicitly ignores interactive filters.

## Dashboard views

Suraj requested a separate Data quality page. Each sidebar link now selects a single view using the existing URL fragments. Overview retains the two-minute summary. Data quality uses the full authorized scope and hides dashboard filters. Returning to the dashboard restores the current filters. Zone and salesperson rankings remember independent choices of revenue or gross profit.
