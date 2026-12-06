# Course Stack operations

This runbook covers a single Next.js frontend, an Express API, and PostgreSQL. The repository contains local Docker Compose configuration. Record the production host, deployment workflow, database backup settings, and email provider here once selected. Verification email procedures apply when the first discussion release ships. [System design](SYSTEM_DESIGN.md) · [Local Compose configuration](../backend/docker-compose.yaml)

## Deploy and roll back

1. Record the commit being deployed and the last working release. Set `COURSE_STACK_AUTH_ORIGIN` for the frontend build and runtime, then run `npm ci` and `npm run build` in each app directory. Provide the API’s database settings through `backend/.env`, which the API loads at startup. Run the API with `NODE_ENV=production` and serve the public frontend over HTTPS for the session cookie.
2. For a release that changes the schema, test the change against a restored database and take a backup before deploying. Express currently initializes tables on startup. Check that the old release can still run against the new schema if you plan to roll back application code.
3. Start the backend with `npm start` from `backend/` and the frontend with `npm start` from `frontend/`, or use the hosting platform’s equivalent. Check that the API starts successfully and that the public frontend can load `/api/courses`. Sign in and out with a test account. For discussion releases, run the launch checklist on staging.
4. If the release fails, route traffic back to the previous working build if its schema is compatible. Recheck the catalog and sign-in through the public origin. If the schema is incompatible, keep affected writes paused while deciding whether to roll forward or restore to a separate database. Check what writes would be lost before switching databases.

## Refresh the catalog

1. From the repository root, export the source into a review file. Compare the record count and a few known course codes with the previous export. Investigate unexpected drops or gaps before importing.

   ```sh
   python3 backend/scripts/scrape_binghamton_courses.py -o catalog-preview.csv
   ```

2. Verify which database `backend/.env` targets. For a repeatable import, save the results pages and rerun the preview command with those files as positional arguments. Import those same files with `--import-db`. Pass every results page you want included.

   ```sh
   python3 backend/scripts/scrape_binghamton_courses.py saved-page.html -o catalog-import.csv --import-db
   ```

3. Check the import summary and search for a few updated courses through `/courses`. Compare the CSV and database if the counts differ. The importer upserts by code and retains rows omitted from the input, so total database rows can exceed the CSV count. For an import error, check source parsing, database connectivity, and the TypeScript importer output before retrying. [Scraper](../backend/scripts/scrape_binghamton_courses.py) · [Importer](../backend/scripts/import_courses.ts)

## Diagnose verification email failures

1. Check whether signup or resend created a pending verification and whether the email provider accepted the send request. Use timestamps, request IDs, and provider message IDs to correlate events. Keep verification links, raw tokens, and credentials out of logs and support messages.
2. If the provider rejected the send, check its error reason, sender-domain setup, credentials, and sending limits. If it accepted the send, check delivery events for delays, bounces, or suppressions. For a delivered message, check the recipient’s spam folder and confirm they are using the newest link.
3. If the link opens but confirmation fails, check the public HTTPS origin, expiration time, and whether a resend or prior confirmation invalidated it. Once delivery recovers, request a fresh link and complete signup through a test Binghamton mailbox.

## Back up and restore PostgreSQL

Use the hosting provider’s backup and point-in-time recovery features when available. Record the backup schedule, retention, and the last successful restore drill. Store manual exports in restricted storage because they contain account and discussion data.

For a manual logical backup, the example assumes `course_stack_source` and `course_stack_restore` are configured PostgreSQL connection services. Point the restore service at a newly created, isolated database and ensure its restore role can create the app’s schema objects. Use a PostgreSQL client compatible with the server. [pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html) · [pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html)

```sh
pg_dump --dbname='service=course_stack_source' --format=custom --file=course-stack.backup
pg_restore --list course-stack.backup
pg_restore --dbname='service=course_stack_restore' --single-transaction --no-owner --no-acl course-stack.backup
```

1. Confirm the restore succeeds and grant the application role the access it needs. Point a staging deployment at the restored database and check catalog counts, sign-in, and representative threads and replies if discussions are enabled.
2. Before any production cutover, pause writes and record the recovery point and which later changes are missing. Invalidate restored sessions and pending verification links. Reconcile deletions made after the recovery point before exposing restored discussions so deleted threads stay out of public view.
3. Update the API’s database settings, restart it, and run the public catalog and account checks through the frontend. Record the recovery point, observed data loss, and results before reopening writes.
