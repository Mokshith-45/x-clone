# Supabase

Supabase is the planned Postgres backend for this project. The frontend is still using mock data and browser storage, so there is no Supabase schema or live connection yet.

## Repository layout

- `migrations/` — version-controlled SQL schema changes and Row Level Security policies.
- `functions/` — optional Supabase Edge Functions for trusted server-side work.

Create the initial schema migration only after settling the data model for profiles, posts, follows, likes, replies, and notifications. Protect user-owned data with Row Level Security policies and never put a service-role key in client-side code.

## Local configuration

The root `.env.example` lists the public project URL and client key for the future frontend integration. Copy it to `.env.local` and replace the example values when a Supabase project is ready. These variables are not read by the app yet.
