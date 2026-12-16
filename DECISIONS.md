# Architecture decisions

## Phase 1: authentication and schema boundaries

- Use Supabase Auth with `@supabase/ssr` cookie sessions and server-verified `auth.getUser()` checks.
- Keep user/profile identity keyed by the Supabase UUID; usernames are editable display identifiers.
- Reuse existing tables, RLS policies, profile-creation trigger, and notification triggers. Do not use a service-role key, duplicate profile creation, or client-inserted notifications.
- Keep runtime demo content out of the application. Storybook fixtures remain isolated from live routes.

## Phase 2: profile and social graph

- Use Cloudinary instead of Supabase Storage for profile images so the image workflow can later support post media with the same provider.
- Perform signed avatar uploads and deletions only in authenticated Node.js Route Handlers. The browser never receives Cloudinary credentials or chooses the trusted asset public ID.
- Validate and re-encode avatar images with Sharp before upload; enforce a 3 MB limit and accept only decoded JPEG, PNG, or WebP input.
- Upload a unique user-namespaced avatar first, persist the Cloudinary response to the authenticated user's profile, and delete the prior asset only after the database update succeeds. Use conditional updates to avoid deleting an asset still referenced by a concurrent change.
- Treat Cloudinary cleanup as best effort after the profile reference is updated. Return a sanitized warning when cleanup cannot be confirmed rather than claiming success.
- Use simple newest-first account discovery and a paginated directory instead of search, personalization, or recommendation algorithms.
- Use profile UUIDs for all follow relationships and cache scoping. Usernames are normalized for profile URLs but are never relationship identifiers.
- Let the existing database follow trigger create notifications. The app does not insert a second notification or call the trigger using RPC.
- Preserve the current database schema and RLS. A case-insensitive unique username index is only an optional, separately reviewed migration because the existing constraint may be case-sensitive.
- Keep avatar writes inside this app's server-side Cloudinary flow, but recognize that the supplied authenticated column grants still permit direct database writes by other clients; stronger global enforcement needs separate database permission design.

## Supabase schema proposal

`supabase/proposed_migrations/username_case_insensitive_unique.sql` is an unexecuted proposal. It exists because the application checks username collisions, but authenticated clients with permitted profile-column updates can write through other paths and race that check. A unique index on `lower(username)` makes case-insensitive uniqueness a database invariant. Review and resolve existing case-insensitive duplicates before applying it.
