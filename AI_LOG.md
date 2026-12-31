# AI usage log

**Suraj Mundhada** · [SAR Logistics dashboard and enquiry tracker](README.md)

I used ChatGPT for analysis and Codex to write the application, database migrations, importer, tests and documentation. I did not use Claude. I chose the reporting rules and access boundaries, questioned the proposed treatment of ambiguous records and reviewed the interface. Codex ran the calculations and automated checks.

## Five prompts that shaped the result

These are excerpts from my messages, with the original wording preserved.

### 1. Exchange rates

> why dont we use current rates or currency exchange rates for usd and aed

I wanted a defensible INR conversion. Using today's exchange rate would make the same shipment change value on each rerun. I chose the booking date as a consistent assumption. The importer uses a saved set of historical FBIL rates via Frankfurter, falls back to the latest prior publication and rounds revenue and cost separately to paise. Unresolved booking dates stay outside the headline totals.

### 2. Duplicates

> if we have a duplicate job its mostly an accident so i think we should delete them if everything like each column is same

I asked for a comparison across all 16 source fields before any normalization. This removed 30 extra copies from the calculation and left 1,500 jobs. Keeping the original CSV makes it possible to trace each decision back to its source row.

### 3. Ambiguous dates

> why mark date as missing i would say let be date but mark for review make a column and add yes there and which are not marked for review of that only we would do total

I wanted a branch to see exactly what had been entered. We kept the original date, recorded the interpretation and added a review reason. After cancellations, 41 unresolved dates and seven chronology conflicts stayed out of the KPIs.

### 4. Loss-making jobs

> explain this in detail so we incurred loss here right so we could make a additional column of loss/profit in a particular but why would we do a loss make a trade in loss?

This question led to a job-level check of all 20 losses. I wanted the dashboard to distinguish a business loss from a possible entry error. The investigation below changed which jobs contributed to gross profit.

### 5. Sales access

> keep it to revenue, shipment status, payment info and enquiries as i dont think they should be aware of profit margins

I chose to protect profitability at the database boundary. The sales query returns a verified job reference, revenue, status, invoice date and payment date. Enquiries are restricted to their owner. We checked the fields returned to sales and tested that one salesperson could not access another's enquiries locally.

## Where the AI got it wrong

### The first parser assumed day-first dates

**What exposed it.** The initial Python check failed on `09/19/2026` because it treated 19 as a month. Simply reversing every date would still leave values such as `09/10/2026` ambiguous.

**What changed.** The audit checks both interpretations against the reporting period and invoice order. For job `SAR26230`, the 16 September invoice supports 10 September over 9 October. If neither rule settles the date, the job goes to the branch for review.

### The initial recommendation kept all 20 losses

**What exposed it.** The row-level check showed that five jobs accounted for ₹1,03,78,600 of ₹1,10,70,310 in losses. Each had a margin below −660%. The cost distribution independently flagged the same five.

**What changed.** I approved a rule requiring both unusually high cost and a margin below −100%. The audit preserves the original amounts and holds those five jobs for confirmation. It retains 15 losses totalling ₹6,91,710. A possible decimal error was investigated, but no amount was silently rescaled.

### A security header broke sign-in

**What exposed it.** The build passed, but a real browser login returned `Invalid origin`. The initial `no-referrer` policy could suppress the origin required by the form handler.

**What changed.** Codex changed the policy to `same-origin` and kept the server's exact origin check. Hosted leadership and sales logins then succeeded. A test enquiry persisted across sign-out, disappeared from follow-ups when marked Won and was removed after testing.

## Verification

The [snapshot checks](tests/check.mjs) imported the data twice and passed 48 financial comparisons. [Browser tests](tests/browser.py) covered the five KPIs, separate report view, ranking controls, filter preservation and mobile layout. Hosted checks covered leadership and sales. Zone, branch and two-salesperson isolation were checked locally.

[Reporting rules and trade-offs](DECISIONS.md) · [Reproduce the results](README.md#run-locally)
