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

## Reporting rules

Gross margin is total GP divided by total recorded revenue. Quartiles use inclusive linear interpolation and stay fixed when dashboard filters change. The audit preserves original values and records reasons for review. Business exceptions can remain in the financial totals.

## Reconciliation

1,530 rows − 30 duplicate copies − 115 cancellations − 48 date holds − 4 extreme margins − 5 extreme costs = 1,328 eligible jobs.

Recorded revenue ₹34,38,65,037.64 less cost ₹29,15,11,512.56 gives GP ₹5,23,53,525.08 and GP margin 15.23%. The 434 eligible paid jobs cover 18,650 invoice-to-payment days, averaging 42.97 days.

## 010 · Approved · Invoice age at 15 December 2026

Show 15 December 2026 as the fixed reporting date inferred from the data, the latest recorded invoice or payment. Use invoice age strictly greater than 60 calendar days with no recorded payment. Of 768 eligible invoiced jobs without payment dates, 171 have invoices dated before 16 October. Nine are exactly 60 days old and excluded from that count. Recorded job revenue for the 171 is ₹4,63,78,750.49. Outstanding balances and contractual due dates are unavailable. Keep the four additional affected jobs under review visible separately. Use the actual current date for live CRM reminders.

## 011 · Access boundaries

The [access matrix](README.md#access-and-architecture) describes the deployed roles. A management user can only compare shipments inside their authorized scope. Leadership can compare all zones. Cross-zone summaries for zonal heads and manager access to enquiries remain deferred.

The database checks the active profile and assignment. Salespeople see only verified shipments and their own enquiries. A reporting alias never grants access. The sales projection omits costs, margin, profit indicators and internal review reasons.

## 012 · Application structure

The [Python audit](scripts/audit.py) applies the date and currency rules once. The [exporter](scripts/export.py) uses those results to prepare a transactional import. [Database migrations](supabase/migrations) enforce access. Next.js route handlers verify sessions and write origins, then render the appropriate workspace.

The dashboard sums integer paise in the browser for the authorized snapshot. This keeps filters responsive for the supplied dataset. Larger imports need server-side aggregation, pagination and a separate correction process.

## 013 · Review workflow

Suraj requested separate sidebar views after the ranking button ran into the data quality report. Overview now keeps the meeting summary together. The report ignores interactive filters so its totals remain reproducible. Revenue and gross profit selectors operate independently for zones and salespeople.

[Database checks](tests/check.mjs) cover permissions and financial reconciliation. [Browser checks](tests/browser.py) cover navigation, filters, ranking, themes and mobile widths. [Release checks](RELEASE.md) describe how to verify the hosted app and close reviewer access.
