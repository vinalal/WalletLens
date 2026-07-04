# WalletLens

WalletLens is a production-oriented personal finance web application built with React, TypeScript, Vite, TailwindCSS, Supabase, PostgreSQL, React Hook Form, TanStack Query, and Google Gemini.

The application is designed as a personal financial knowledge base. It supports structured expense capture, allocation-aware spending, budgets, assets, tags, search/filtering, and a Gemini-powered assistant that translates user questions into safe read-only SQL queries.

## Features

- Supabase Auth with Google login and email login links
- Row-level security so each user only sees their own data
- Fixed category and subcategory taxonomy with system-only rows
- Expenses with recurring, allocation, tag, and asset-life metadata
- Dashboard with monthly spend, needs vs wants, trends, category breakdowns, payment methods, recurring expenses, and upcoming renewals
- Advanced search and filtering
- Gemini assistant with SQL generation and answer generation separated into distinct steps
- Theme preference, currency preference, CSV/JSON export, and CSV import for the app's own format

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local environment file from the example and fill in your Supabase and Gemini values:

```bash
cp .env.example .env
```

3. Run the database migration in Supabase:

```bash
supabase db push
```

4. Start the app:

```bash
npm run dev
```

## Environment Variables

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_GEMINI_API_KEY`
- `VITE_GEMINI_MODEL`
- `VITE_APP_NAME`
- `VITE_DEFAULT_CURRENCY`

## Database

The database schema lives in `supabase/migrations/202607040001_init.sql`.

It creates:

- `users`
- `expenses`
- `tags`
- `budgets`
- `assets`
- `categories`
- `subcategories`
- `expense_tags`

It also enables:

- fixed system taxonomy seeding
- row-level security for every user-owned table
- automated `updated_at` timestamps
- allocation-aware expense normalization
- a restricted `run_safe_analytics_sql` RPC for the assistant workflow

## Assistant Architecture

The assistant flow is intentionally split into two steps:

1. Gemini translates the user question into a single SQL statement.
2. Supabase executes that SQL through `run_safe_analytics_sql`.
3. Gemini then turns the returned rows into a natural language answer.

The assistant never receives the whole database.

## Deployment

Recommended deployment:

- Frontend: Vercel
- Backend: Supabase

For production:

- Set all Vite environment variables in your deployment platform
- Configure Google OAuth and email auth in Supabase
- Apply the migration before using the app
- Confirm row-level security is enabled for all tables

## Notes

- CSV import is limited to the app's own export format.
- System categories and subcategories are read-only in the UI and protected by policy in the database.
- Allocation is stored on a single expense record and computed dynamically.
