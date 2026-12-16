# Architecture decisions

## Existing application boundaries

- Keep Supabase Auth cookie sessions and verify the current user with `auth.getUser()` in protected Route Handlers.
- Use the session-scoped Supabase client and existing RLS; never use a service-role key to bypass row ownership.
- Keep profile/post identity on UUIDs and use public profile fields only; never expose authentication email addresses.
- Preserve the existing posts, follows, likes, replies, and notifications tables, constraints, policies, and trigger behavior. No live schema changes are applied by the app.
- Keep image operations server-side through the existing Cloudinary client and validate image bytes before upload.

## Engagement and replies

- Store likes and replies in their existing relational tables instead of adding denormalized counters to posts.
- Read exact like/reply counts without downloading all relation rows. The post-page API batches viewer-like lookup and count-only queries for the page so PostCards do not issue their own requests.
- Use optimistic like/unlike updates across the signed-in viewer's feed, profile, and detail caches. Cancel in-flight queries, snapshot the affected caches, roll back on failure, and reconcile with the API's authoritative count/state on success.
- Use explicit desired-state like and unlike operations with insert/delete. Do not use toggle endpoints or an upsert that requires update permission; the existing unique constraint prevents duplicate likes.
- Keep replies flat and text-only. Use ascending `(created_at, id)` cursor pagination for conversation order and leave post/feed order newest-first.
- Do not insert newly submitted replies into cursor pages before the database confirms them. Keep a successful new reply visible separately until an authoritative page includes it.
- Allow only the reply owner to delete a reply, and use the shared destructive confirmation dialog. Preserve the existing confirmation/toast providers instead of creating duplicates.

## Notifications and Realtime

- Let the existing PostgreSQL triggers create follow, like, and reply notifications. Do not insert notifications from the client or Route Handlers, call trigger functions through RPC, aggregate history, or delete historical notifications when activity is undone.
- Protect notification history with existing recipient-scoped RLS. The application updates only `is_read`; it never grants or uses notification insert/delete permissions.
- Use one Supabase Realtime channel per authenticated application instance, filtered by the current recipient UUID. Do not subscribe to feed or engagement changes.
- Treat Realtime payloads as invalidation signals, not complete UI records. Refetch joined notification data and the exact unread count from Postgres after inserts, read-state changes, initial subscription, and reconnects.
- For mark-all-read, update only unread rows and return the IDs changed by that database statement. This avoids marking notifications that arrive concurrently as read.
- Keep notification queries viewer-scoped and clear or isolate caches when auth changes. Use query focus/reconnect refetch as a fallback for missed Realtime events.
- Require only `public.notifications` in the `supabase_realtime` publication. Check before adding it, and do not enable publication events for unrelated tables.

## Scope and verification

- Keep this MVP on Next.js Route Handlers, Supabase JS/SSR, TanStack Query, and the existing UI primitives. Do not add a separate WebSocket service, database table, counter column, or new runtime dependency.
- Keep Storybook data isolated from runtime routes.
- Verify type/build/story builds locally; test RLS, triggers, publication configuration, and two-account Realtime behavior manually against the configured Supabase project.
