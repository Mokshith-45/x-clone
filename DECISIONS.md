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

## Evaluated alternatives

These are project-fit decisions, not claims that one service is universally superior. The existing hosted schema and integrations are preserved; no vendor migration or database change is part of this phase.

### Supabase Postgres vs MongoDB Atlas or Neon

**Keep Supabase.** The app's data is relational: profiles connect to follows, posts, likes, replies, and notifications. Existing foreign keys, unique constraints, RLS, Auth sessions, and notification triggers are already part of the project. MongoDB Atlas would require replacing these data and authorization boundaries; Neon supplies Postgres but would still require separate authentication, authorization, and realtime infrastructure. A move could be revisited if a specific scale or platform need appears.

References: [Supabase Auth](https://supabase.com/docs/guides/auth), [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security), [MongoDB Atlas documentation](https://www.mongodb.com/docs/atlas/), [Neon documentation](https://neon.tech/docs/introduction).

### Supabase Realtime vs Socket.IO

**Keep Supabase Realtime for notifications.** The existing Postgres notification rows are the source of truth, and a recipient-filtered change feed can invalidate the app's cached queries without adding a separate server or message broker. Socket.IO offers more control over custom event routing and transport, but would add connection management, deployment, authentication, and synchronization work that this notification use case does not require.

References: [Supabase Realtime](https://supabase.com/docs/guides/realtime), [Socket.IO documentation](https://socket.io/docs/v4/).

### Vercel vs Cloudflare Pages

**Prefer Vercel for the current manual deployment path.** This project uses the Next.js App Router, server Route Handlers, middleware, and Node image processing. Vercel provides a direct Next.js deployment path; Cloudflare remains a valid option when its current Next.js runtime support and Node compatibility are verified against the complete app. Neither provider is configured or deployed by this repository.

References: [Next.js deployment](https://nextjs.org/docs/app/building-your-application/deploying), [Vercel's Next.js guide](https://vercel.com/docs/frameworks/nextjs), [Cloudflare Pages Next.js guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/).

### Cloudinary vs Cloudflare Images

**Keep Cloudinary for the existing image lifecycle.** The current server flow validates and re-encodes files, stores Cloudinary's returned secure URL and public ID, and performs ownership-checked cleanup. Cloudflare Images is a reasonable alternative for a future image-service migration, but changing providers would require a planned asset migration and updated upload, deletion, and failure-recovery behavior.

References: [Cloudinary image uploads](https://cloudinary.com/documentation/upload_images), [Cloudflare Images](https://developers.cloudflare.com/images/).

### shadcn/ui and Radix vs a packaged component framework

**Use locally owned primitives with Radix behavior.** The project needs a small set of styled controls, not a second visual system. The `cn` helper, Tailwind semantic tokens, CVA button, and Radix Alert Dialog keep markup and styling editable in the repo while using accessible interaction primitives. A larger packaged framework could be reconsidered if the product needs a broad component catalogue or an established design language.

References: [shadcn/ui documentation](https://ui.shadcn.com/docs), [Radix Alert Dialog](https://www.radix-ui.com/primitives/docs/components/alert-dialog), [Tailwind CSS documentation](https://tailwindcss.com/docs).
