# AI usage log | Sales, operations and enquiries

[Reviewer walkthrough](README.md#two-minute-walkthrough) · [Decision record](DECISIONS.md) · [Verification](#verification)

**Five jobs accounted for more than 93% of recorded losses.** The AI initially recommended keeping all 20 loss-making jobs. I asked for a breakdown because a branch manager needs to know whether to review pricing or verify an entry.

I used **ChatGPT** to explore the data and compare approaches. **Codex** wrote the application, importer, database migrations, tests and documentation, and ran the checks. I set the reporting and access rules, challenged the proposed defaults and reviewed the deployed interface. I did not use Claude.

## Five prompts that shaped the product

The headings summarize my intent. Expand any section to see my original wording.

### 1. Which losses should a branch investigate?

The same five jobs stood out in a separate cost check. I approved two conditions for a cost hold. Cost had to exceed the upper outlier threshold and margin had to fall below −100%. We preserved the source amounts and kept the other **15 losses** visible in Exceptions.

<details>
<summary>Original prompt 1</summary>

> explain this in detail so we incurred loss here right so we could make a additional column of loss/profit in a particular but why would we do a loss make a trade in loss?

</details>

### 2. What should happen when both date formats are valid?

The AI’s day-first parser failed when it read 19 as a month. A quieter error was also possible. Both interpretations of `09/10/2026` are valid, but a 16 September invoice supports 10 September over 9 October.

I asked to preserve the original date and the reason for each decision. Dates that the reporting period and invoice order could not resolve went to branch review and stayed out of KPIs.

<details>
<summary>Original prompt 2</summary>

> why mark date as missing i would say let be date but mark for review make a column and add yes there and which are not marked for review of that only we would do total

</details>

### 3. Should last month's revenue change when exchange rates move?

I initially asked about current rates. Rerunning the report could then change last month’s totals. I chose booking-date rates pending finance confirmation. The [audit](scripts/audit.py) uses saved FBIL rates via Frankfurter, falls back to the latest earlier publication and rounds each amount to paise before calculating gross profit.

<details>
<summary>Original prompt 3</summary>

> why dont we use current rates or currency exchange rates for usd and aed

</details>

### 4. What does a salesperson actually need to see?

I wanted a rep to follow up on an unpaid invoice without exposing internal pricing. The [sales query](supabase/migrations/202612300001_access.sql) returns only the job reference, revenue, status, invoice date and payment date for verified assignments. A name match alone never grants access.

The same principle applies to enquiries. PostgreSQL derives ownership from the signed-in profile. The tests try to assign an enquiry to another salesperson and change the owner of an existing record. Both operations must fail.

<details>
<summary>Original prompt 4</summary>

> keep it to revenue, shipment status, payment info and enquiries as i dont think they should be aware of profit margins

</details>

### 5. How can the next change be easy to check?

I asked for simple code and a record of decisions. Python interprets source rows, PostgreSQL enforces access and the browser filters the authorized snapshot. This keeps the current dashboard responsive. For larger datasets, I would measure response size and query time, then move aggregation into SQL and paginate the details.

<details>
<summary>Original prompt 5</summary>

> sure also keep track of ai log and imp design decisions i took and all also keep simple organised code and use sdlc and solid principles

</details>

## Two details I changed during review

| What I noticed | Decision |
| --- | --- |
| A repeated job number might represent a correction. | Compare all 16 original fields before normalization. Remove only identical copies and retain the source row references. |
| The ranking button ran into the report, and “GP” was unclear. | Spell out gross profit, move the selector into the ranking card and give Data quality its own view. A zonal head can scan Overview first and investigate a figure without losing filters. |

## A production failure the build missed

The build passed, but the first live browser login returned `Invalid origin`. The generated `no-referrer` policy could suppress the origin that the server checked on form submissions. Codex changed the policy to `same-origin` and kept the server's exact origin check. Leadership and sales logins then succeeded. The [smoke test](tests/smoke.mjs) now checks the header and rejection of a cross-origin write.

## Verification

| Evidence | What it established |
| --- | --- |
| [Snapshot and database tests](tests/check.mjs) | Two imports and 48 financial comparisons passed. Local tests covered branch boundaries, two salespeople, ownership changes and revoked access. |
| [Browser tests](tests/browser.py) | Checked the five KPIs, ranking controls, filter preservation, report navigation and mobile layout. |
| Hosted walkthrough | Leadership saw all four zones. The West reviewer saw only West and matched the audit. The sales workspace omitted cost and profit indicators. An earlier test enquiry persisted across sign-out and left follow-ups when marked Won. |

## What I would do differently

Next time I would define expected outcomes for three cases before asking AI to write code — a date that parses two ways, a genuine loss and an unusually high cost. Each forces a decision about what a manager should see and what a branch still needs to confirm.

## Public review and access control

When the reviewer asked for a public link and repository, I wanted to keep the original commit history and role checks. Codex helped separate the two access paths. An early synthetic demo had different totals, which would have made it hard to assess the cleaning decisions. The final export uses the fictional assignment figures and replaces names and job IDs. The CRM sandbox keeps sample changes in browser storage.

**Trade-off.** A visitor can inspect the exported amounts and dates. Aliases help presentation but cannot guarantee anonymity. Real shipment data would require a different release decision. Staff sessions still use Supabase and database role checks.
