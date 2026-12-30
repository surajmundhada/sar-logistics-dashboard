# SAR • Private database milestone

This is an implementation checkpoint for a private Next.js and Supabase project. No dataset, credentials, hosted service or browser app is included.

## Run locally

Use Node 22 and run `npm ci` followed by `npm test` from this folder. The test creates an in-memory PostgreSQL instance with PGlite, creates stand-ins for auth.users and auth.uid(), applies the migration and checks synthetic records. It makes no connection to Supabase. Never install the test identities or test auth functions on a host.

## Access contract

- The private sar schema must remain outside exposed Data API schemas. Provision profiles through a trusted admin process. They start disabled. Verify owner assignments independently before setting owner_verified. Never use a display name or a client-supplied role to grant access.
- Sales can call public.my_shipments() for their verified job, INR revenue, status and invoice/payment dates. Review eligibility is deliberately absent. They can insert their own public.enquiries without specifying owner or stage, read their own entries and update stage and follow_up. Keep expected_volume as text to preserve units.
- Managers have scoped SQL read access to shipments, financials and issues. Branch uses the booking branch, zone uses that branch's zone, leadership sees all. No management enquiry access or out-of-zone comparison is enabled in this build. Identity, FX and directory tables are admin-only.
- Apply only the migration to a fresh private Supabase development project after review. Test PostgREST with real authenticated sessions before release. Use session-bound calls and explicit projections, never a service-role client in the UI. Recheck default privileges and any existing policies. Private tables still need scoped dashboard RPCs. The invoice ageing date is 15 December 2026. CRM reminders should use today's date in Asia/Kolkata and exclude Won and Lost.

## Next implementation prompt for Claude

Review the migration and tests before editing. Preserve the access boundaries and write the Next.js application in TypeScript with Supabase Auth. Start with a signed-out redirect and a protected page for one salesperson. Show only the fields returned by my_shipments. Add a persistent enquiry form, stage changes and today/overdue lists. Use server-verified sessions, disable shared caching and test two distinct users. Do not use a service key or publish data. Show me the changes and tests before deployment.

Prioritize Parts A and B for the next review. Add scoped management analytics, the private importer and issue examples against the approved decisions. Check 1,328 jobs, INR 343865037.64 revenue, INR 52353525.08 GP, 15.23% margin, 42.97 days and 200 distinct exception jobs. Reconcile all six filter dimensions before release. Keep the offline preview private and never serve its embedded records as application assets.

## Remaining work

Actual sign-in, full importer, scoped dashboard queries, role-specific pages, report, live reminders, integration and performance tests, private repository sharing and deployment are pending. Review management enquiry visibility and fixed zone comparisons separately. No user records or production policies were changed.
