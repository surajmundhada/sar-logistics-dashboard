# Release checklist

1. Keep the repository private. Deploy from Git rather than uploading the working folder. Keep the private folder off the host. Check the project root contains package.json and lib/shell.html.
2. Use an empty Supabase project with public registration disabled. After the local snapshot checks in README.md run `python3 scripts/release.py`. Run private/setup/01-schema.sql once, then 02-snapshot.sql and 03-check.sql in order. This replaces the manual migration and import steps. The second file contains private data. Use a direct database connection with psql if the SQL editor cannot accept the full file.
3. Check for 1,328 jobs, ₹343,865,037.64 revenue, ₹52,353,525.08 GP, 15.23% margin and 42.97 days. Provision confirmed accounts and profiles using README.md. Keep sales ownership unverified until assigned explicitly.
4. Set the three environment variables from README.md, use the final site origin without a trailing slash and redeploy. Keep sign-in public and use individual temporary credentials. Never put a password in Git.
5. In separate browser sessions check leadership totals and sales restrictions. Create a synthetic enquiry due today, move it to Quoted, sign out and back in and confirm persistence. Change to Won and verify it leaves the follow-up list. Check a second salesperson cannot see it. Verify disabled profiles lose access.
6. Review README.md and AI_LOG.md. Confirm the recipient and private repository collaborator with the recruiter because the brief uses placeholders. Share only after approval. Remove reviewer access after evaluation.
