# GCP CI/CD Setup

This repo deploys the web app to Cloud Run using GitHub Actions and Artifact Registry.

## GitHub repository variables

Create these under `Settings -> Secrets and variables -> Actions -> Variables`:

- `GCP_PROJECT_ID`
- `GCP_REGION`, for example `us-central1`
- `GAR_REPOSITORY`, for example `instareply`
- `CLOUD_RUN_SERVICE`, for example `instareply-web`
- `NEXTAUTH_URL`, for example `https://your-cloud-run-url`
- optional: `CLOUD_RUN_MIN_INSTANCES`, `CLOUD_RUN_MAX_INSTANCES`
- optional: `ENABLE_HUBSPOT`, `ENABLE_SHEETS`

## GitHub repository secrets

Create these under `Settings -> Secrets and variables -> Actions -> Secrets`:

- `GCP_WORKLOAD_IDENTITY_PROVIDER`
- `GCP_SERVICE_ACCOUNT`

Use GCP Secret Manager for runtime values. The deploy workflow expects these secret names:

- `DATABASE_URL`
- `REDIS_URL`
- `NEXTAUTH_SECRET`
- `INSTAGRAM_APP_ID`
- `INSTAGRAM_APP_SECRET`
- `INSTAGRAM_VERIFY_TOKEN`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_FROM`
- `GOOGLE_SERVICE_ACCOUNT_JSON`
- `HUBSPOT_API_KEY`
- `SENTRY_DSN`

## Notes

The deploy workflow ships the Next.js web service. This app also has a long-running Redis worker in `worker/index.ts`; deploy that as a separate always-on process for production DM processing.

Prisma migrations are available through the manual `Run GCP Prisma Migrations` workflow. The current repo has a Prisma schema but no committed migration files yet, so create migrations with:

```bash
npm run migrate:dev -- --name init
```

Then commit the generated `prisma/migrations` folder before relying on `prisma migrate deploy` in production.
