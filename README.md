# X Clone

A responsive X-inspired social application built with Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4, TanStack Query, Supabase, and Cloudinary.

## Project status

| Area | Status |
| --- | --- |
| Authentication | Supabase email signup, confirmation, sign-in, session refresh, protected routes, and sign-out |
| Profile management | Authenticated display name, username, and bio edits; username changes preserve UUID identity |
| Avatars | Authenticated, server-signed Cloudinary upload, replacement, and removal with local silhouette fallback |
| Account discovery | Real profile suggestions and a paginated `/people` directory |
| Social graph | Follow/unfollow, profile counts, and paginated followers/following lists |
| Posts and timeline | Text/image posts, owner-only deletion, profile timelines, post detail, and chronological Following feed |
| Engagement | Database-backed likes, optimistic like/unlike updates, exact counts, and viewer-specific liked state |
| Replies | Flat text replies, oldest-first cursor pagination, owner-only confirmed deletion, and synchronized counts |
| Pagination | Keyset cursor pages of 10 posts, with Intersection Observer and manual Load more fallback |
| Notifications | Trigger-generated follow/like/reply notifications, unread badge, read controls, and user-filtered Supabase Realtime |
| Demo data | No runtime demo accounts, posts, replies, or notifications; Storybook fixtures remain isolated |

This phase uses the existing Supabase tables, constraints, RLS policies, and triggers. It does not create, drop, or alter live database objects and does not use a service-role key.

Architecture alternatives and the reasons for the chosen services are documented in [DECISIONS.md](./DECISIONS.md).

## Tech stack

- Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS 4
- TanStack Query for viewer-scoped profile and social caches
- Supabase Auth, Postgres Data API, Supabase Realtime, and `@supabase/ssr`
- Zod for profile, follow, authentication, and request validation
- Cloudinary Node SDK for server-signed avatar and post image operations
- Sharp for actual image decoding, validation, resizing, and re-encoding
- Storybook with a11y/docs addons for isolated, themed component examples
- ESLint, TypeScript checks, and Vitest for local quality checks

## Architecture

The browser uses the cookie-backed Supabase client for authenticated, RLS-protected reads. Next.js Route Handlers use the server Supabase client and verify the current user with `auth.getUser()` before mutations. The browser never supplies a profile owner ID, Cloudinary public ID, or image URL for writes. Post APIs provide authenticated publishing, deletion, detail, profile timelines, and the chronological Following feed. Engagement and notification APIs use the same cookie-backed session and rely on existing RLS.

See [`DECISIONS.md`](./DECISIONS.md) for the architecture decisions and tradeoffs behind these boundaries.

```mermaid
flowchart LR
  Browser["Browser UI<br/>Next.js App Router"]
  Query["TanStack Query<br/>viewer-scoped cache"]
  RouteHandlers["Next.js Route Handlers<br/>auth, validation, mutations"]
  SupabaseAuth["Supabase Auth<br/>cookie session"]
  Postgres["Supabase Postgres<br/>RLS, constraints, triggers"]
  Realtime["Supabase Realtime<br/>notification invalidation"]
  Cloudinary["Cloudinary<br/>validated image assets"]
  Storybook["Storybook"]
  Fixtures["Isolated story fixtures"]

  Browser --> Query
  Query -->|"RLS-protected reads"| Postgres
  Query -->|"authenticated requests"| RouteHandlers
  RouteHandlers -->|"verify user"| SupabaseAuth
  RouteHandlers -->|"session-scoped reads/writes"| Postgres
  RouteHandlers -->|"server-only upload and cleanup"| Cloudinary
  Realtime -->|"recipient-filtered invalidation"| Query
  Storybook --> Fixtures
```

Profile text changes use `PATCH /api/profile`. Avatar uploads and removals use `POST` and `DELETE /api/profile/avatar`. Those handlers upload or clear a database reference before attempting to remove an old Cloudinary asset. Avatar changes use conditional profile updates so concurrent uploads cannot remove an asset still referenced by the profile.

Follow changes use `POST /api/follows` and `DELETE /api/follows/[followingId]`. The existing `notify_on_follow`, `notify_on_like`, and `notify_on_reply` database triggers remain the only notification creators. The app does not insert notifications directly.

Likes use desired-state `PUT`/`DELETE` operations and update viewer-scoped feed, profile, and detail caches optimistically with rollback on failure. Replies are flat, text-only records ordered oldest first with keyset pagination. One Realtime subscription in the authenticated `AppShell` filters notification changes by the current recipient UUID and invalidates server-backed notification and unread-count queries.

## Project structure

```text
.
├── .storybook/                      # Storybook configuration, themes, and addons
├── src/
│   ├── app/
│   │   ├── (main)/                   # Protected home, profile, post, people, and social-list pages
│   │   ├── api/                      # Authenticated profile, social, post, reply, and notification handlers
│   │   ├── auth/confirm/             # Email token-hash verification callback
│   │   ├── auth/confirmed/           # Successful confirmation sign-in prompt
│   │   ├── login/                    # Login/signup route
│   │   └── providers.tsx             # TanStack Query and auth providers
│   ├── components/
│   │   ├── auth/                     # Login, signup, confirmation, and resend UI
│   │   ├── ui/                       # Shared Tailwind/Radix primitives
│   │   ├── AppShell.tsx              # Responsive navigation and account discovery
│   │   ├── DefaultAvatar.tsx         # Remote avatar or accessible local fallback
│   │   ├── EditProfileDialog.tsx     # Profile and avatar editing
│   │   ├── FollowButton.tsx          # Shared follow/unfollow control
│   │   ├── People*.tsx                # Discovery, directory, and relationship lists
│   │   ├── PostComposer.tsx            # Image/text draft and post submission
│   │   ├── PostCard.tsx                # Post rendering, engagement counts, and actions
│   │   ├── ConnectedPostCard.tsx       # Post card connected to optimistic likes
│   │   ├── LikeButton.tsx              # Accessible like action
│   │   ├── ReplyComposer.tsx           # Flat text reply composer
│   │   ├── ReplyCard.tsx               # Flat reply rendering and owner actions
│   │   ├── NotificationItem.tsx        # Follow/like/reply notification rendering
│   │   ├── NotificationFeed.tsx        # Notification loading, empty, and list states
│   │   ├── NotificationBadge.tsx       # Unread count badge
│   │   └── InfiniteScrollSentinel.tsx  # Shared observer and load-more fallback
│   ├── hooks/
│   │   ├── useProfile.ts              # Viewer-scoped profile reads and mutations
│   │   ├── useSocial.ts               # Discovery, counts, follow, and paginated queries
│   │   ├── usePosts.ts                # Feed, profile, detail, engagement, and post mutations
│   │   ├── useReplies.ts              # Cursor pages and reply mutations
│   │   ├── useNotifications.ts        # Notification pages, counts, and read mutations
│   │   └── useRealtimeNotifications.ts # One recipient-filtered Realtime subscription
│   ├── lib/
│   │   ├── cloudinary/server.ts       # Server-only Cloudinary credentials and assets
│   │   ├── posts/server.ts            # Authenticated post pages and batched engagement data
│   │   ├── replies/server.ts          # Oldest-first reply pages and exact counts
│   │   ├── pagination/                # Shared timestamp/UUID cursor validation
│   │   ├── notifications/             # Notification contracts and validation
│   │   ├── supabase/                  # Browser, server, config, and middleware clients
│   │   ├── avatar-validation.ts       # Image decoding and format/size checks
│   │   ├── avatar-validation.test.ts  # Image validation tests
│   │   ├── query-retry.test.ts        # Query retry tests
│   │   └── profile-schema.ts          # Shared profile/follow validation
│   ├── middleware.ts                  # Session refresh and protected route matcher
│   ├── contexts/                     # Auth, confirmation, and toast providers
│   ├── stories/                      # Storybook stories, docs, and isolated fixtures
│   └── types/database.types.ts        # Typed profile, follow, post, like, reply, and notification rows
├── supabase/proposed_migrations/      # Optional, unexecuted schema proposal
├── DECISIONS.md                      # Architecture decisions and tradeoffs
├── README.md                         # Project setup, behavior, API, and verification guide
├── .env.example                      # Placeholder-only configuration
├── eslint.config.mjs                 # ESLint flat configuration
├── package.json
└── vitest.config.ts                  # Vitest aliases and test environment
```

## Local setup

Requirements: Node.js 22 or newer and npm.

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your public Supabase project configuration.
3. Configure the three Cloudinary variables below to enable avatar and post image operations. Text-only posts, authentication, and profile features continue to work without Cloudinary.
4. Install the locked dependencies and start the app:

   ```bash
   npm ci
   npm run dev
   ```

5. Visit [http://localhost:3000](http://localhost:3000).

Never put a Supabase secret/service-role key or Cloudinary API secret in a `NEXT_PUBLIC_*` variable. Do not commit `.env`, `.env.local`, or other local environment files. `.gitignore` excludes them; only the placeholder `.env.example` is tracked.

## Environment variables

| Variable | Required for | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Auth and data | Browser/server |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Auth and data | Browser/server |
| `CLOUDINARY_CLOUD_NAME` | Avatar and post image upload/removal | Server only |
| `CLOUDINARY_API_KEY` | Avatar and post image upload/removal | Server only |
| `CLOUDINARY_API_SECRET` | Avatar and post image upload/removal | Server only |

Image operations fail with an actionable configuration error when credentials are missing. Login, discovery reads, follow operations, text-only profile edits, and text-only posts do not depend on Cloudinary.

## Email confirmation

The Supabase Confirm signup email must link to the app callback with `token_hash` and `type=email`:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email">
  Confirm your email
</a>
```

`/auth/confirm` verifies the token with Supabase. On success, the temporary verification session is cleared and the user is sent to `/auth/confirmed`, which asks them to sign in with their registered email. If a link is expired, already used, or otherwise invalid, the app explains that it could not verify the link and offers sign-in/resend options. If sign-in reports `email_not_confirmed`, the UI explicitly says the account is not confirmed and offers a resend. The app does not infer confirmation from an expired link.

## Supabase assumptions

The application expects the existing `public.profiles`, `public.follows`, `public.posts`, `public.likes`, `public.replies`, and `public.notifications` tables described in the project brief. Existing RLS rules allow authenticated profile reads, self-profile edits on permitted columns, ownership-scoped follow inserts/deletes, own like/reply mutations, and recipient-scoped notification reads/read-state updates.

The `handle_new_user()` trigger creates profiles. The `create_social_notification()` trigger creates follow notifications. The app never creates a duplicate profile or notification, calls a trigger through RPC, changes RLS, or updates restricted timestamps.

The existing schema also grants authenticated users column-level updates for `avatar_url` and `avatar_public_id`. This application only changes those fields through the server-side Cloudinary workflow and never accepts them from profile-edit requests. The existing grant does not, by itself, prevent a separately written Supabase client from attempting direct updates; enforcing Cloudinary-only writes across every possible client would require a separately reviewed database permission design. No RLS or permission changes are included here.

Likes, replies, and notifications use the existing tables and constraints. The application does not add engagement counter columns, notification insert permissions, or new notification triggers. The `notify_on_follow`, `notify_on_like`, and `notify_on_reply` triggers remain the sole source of social notifications, including self-notification prevention.

### Optional case-insensitive username constraint

The profile update endpoint checks case-insensitive username conflicts and handles PostgreSQL error `23505`. The existing unique username constraint may remain case-sensitive, and authenticated database writes outside this API could bypass its pre-check. The optional proposed migration at [`supabase/proposed_migrations/username_case_insensitive_unique.sql`](./supabase/proposed_migrations/username_case_insensitive_unique.sql) adds a unique index on `lower(username)` to enforce this invariant for all database write paths. It is not applied automatically; first resolve any existing case-insensitive duplicates, then review and apply it manually if desired.

## Profile and social behavior

- `/u/[handle]` shows a real profile, join date, database follower/following counts, and an owner-only Edit profile action.
- Profile edits accept only display name, normalized username, and bio. The current user's UUID remains the stable identity after a username change.
- `/u/[handle]/followers` and `/u/[handle]/following` use the correct `follows` direction, batch profile reads, and paginate results.
- `/people` displays registered accounts (excluding the viewer), stable newest-first ordering, batched follow state, and load-more pagination.
- The right sidebar shows up to five newest accounts not already followed. It contains no seeded/demo accounts or email/auth metadata.
- Follow/unfollow uses optimistic status and count updates with rollback on request failure. Duplicate follow requests are idempotent; database triggers remain responsible for notifications.

## Avatar lifecycle

1. The browser previews a selected JPEG, PNG, or WebP locally; nothing is uploaded until Save.
2. The Node.js Route Handler authenticates the user, checks the request origin, enforces the 3 MB limit, decodes the actual image with Sharp, and re-encodes a 400 × 400 WebP.
3. The server uploads to a generated ID under `x-clone/avatars/{userId}/...` using the Cloudinary SDK and stores Cloudinary's returned `secure_url` and `public_id`.
4. A conditional profile update ensures concurrent edits cannot delete an asset still referenced by the profile. If the database update fails, the new asset is removed on a best-effort basis.
5. Only after a successful database update is the previous, user-namespaced asset removed. Cleanup failures return a visible warning; credentials and request contents are not logged.
6. Removal clears the profile references first, then attempts to delete the verified owned asset. The UI displays the local neutral silhouette when no avatar exists or an image fails to load.

No Supabase Storage, unsigned Cloudinary upload, remote URL import, or browser-visible Cloudinary secret is used.

## Post creation and image handling

The composer keeps text and an optional JPEG, PNG, or WebP image in local state. It previews a selected image using a temporary object URL, revokes that URL when replaced or cleared, and sends the file only on submit. Client checks provide immediate 3 MB/type feedback; the Node.js `POST /api/posts` handler repeats size checks and decodes the actual image with Sharp before accepting it. Text length is measured in Unicode code points to match PostgreSQL `char_length`; image-only posts send an empty content string and the stored image URL.

The API authenticates with the request's Supabase cookie session, derives `user_id` from `auth.getUser()`, and never trusts browser-supplied ownership or Cloudinary identifiers. A validated post image is re-encoded as WebP without cropping its aspect ratio, then uploaded with the existing Cloudinary SDK under `x-clone/posts/{userId}/{generatedId}`. The created post stores Cloudinary's returned secure URL and public ID. If the database insert fails, the handler checks for a post referencing the new asset before cleanup; if the database outcome cannot be confirmed, it preserves the asset and tells the user to check before retrying.

Post deletion retrieves the image ID from the database, verifies ownership using both the Supabase user UUID and the post's user UUID, deletes the row first under RLS, then validates the post-asset namespace before asking Cloudinary to remove it. Cloudinary cleanup failures are returned as warnings; the app does not claim the image was removed when cleanup was not confirmed.

## Likes and engagement counts

The post-page API returns exact like and reply counts plus the authenticated viewer's liked state. The server fetches the viewer's likes for a whole page in one query and issues exact count-only queries for each post in that page; it never downloads all likes or replies to calculate counts, and the browser does not issue per-PostCard requests. This avoids depending on optional PostgREST aggregate configuration. Like/unlike APIs derive the actor from the verified session, use insert/delete (not upsert), rely on the unique `(user_id, post_id)` constraint, and return the current liked state and exact count.

The shared like mutation cancels in-flight post queries, snapshots all cached feed/profile/detail representations for that viewer, and immediately updates each matching post. On failure it restores the snapshots, shows an error toast, and refetches only that viewer's post caches. On success it reconciles every cached view with the API's authoritative state. Like notifications are generated only by the existing database trigger.

## Replies

Replies are text-only and flat. The API validates non-empty text up to 280 Unicode code points, derives `user_id` from the session, and relies on the existing insert policy and notification trigger. Reply pages use stable `created_at ASC, id ASC` cursors with 10 rows by default and a maximum of 20. The server fetches author profiles in a batch and obtains exact reply counts without downloading the complete conversation.

The detail page keeps a newly submitted reply visible separately from cursor pages so it cannot change their boundaries. Cached reply counts are synchronized across feed, profile, and detail posts. Deletion is restricted to the reply owner, uses the shared destructive confirmation dialog, verifies the database outcome, and leaves historical reply notifications intact.

## Notifications and Supabase Realtime

The notification API derives `recipient_id` from `auth.getUser()`, returns only that recipient's newest-first cursor pages, and batches public actor/post lookups. RLS remains the privacy boundary. The app only updates `is_read`; it never inserts or deletes notification rows. Mark-all returns the IDs actually changed so notifications arriving during the request remain unread. The unread badge is backed by an exact count query rather than the loaded page.

`useRealtimeNotifications` creates one channel per authenticated `AppShell`, filtered to `recipient_id=eq.<viewer UUID>`. INSERT and UPDATE events invalidate notification pages and unread counts instead of inserting incomplete event payloads into the UI. A successful subscription triggers a refetch to recover events that arrived during initial loading or disconnection. Channel cleanup follows logout, account changes, and unmount; refetch-on-focus/reconnect is the fallback for missed events. The browser uses the existing Supabase URL and publishable key; no new environment variables or WebSocket service are introduced.

The `public.notifications` table must be in the `supabase_realtime` publication. Check this in the Supabase SQL editor:

```sql
SELECT pubname, schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND schemaname = 'public'
  AND tablename = 'notifications';
```

Only if that query returns no row and the table exists, run this once as a database owner:

```sql
ALTER PUBLICATION supabase_realtime
ADD TABLE public.notifications;
```

This enables change delivery only for `notifications`; it does not replace RLS and does not grant users access to other recipients' rows. Do not run it if the table is already listed.

## Following feed and pagination

`GET /api/feed` derives the viewer from the verified cookie session, pages through all their `follows.following_id` rows (avoiding silent PostgREST row-limit truncation), then queries posts by those author UUIDs. The current user's own posts and posts from unrelated accounts are excluded. Profile post pages use the viewed profile UUID. Both use database ordering `created_at DESC, id DESC`.

The API returns 10 posts by default and accepts a validated page size up to 20. It fetches one extra row to determine `hasMore` and returns a base64url cursor containing the last returned `created_at` and UUID. The next request applies the descending keyset predicate `(created_at < cursor.created_at) OR (created_at = cursor.created_at AND id < cursor.id)`. Cursor JSON, timestamp, and UUID are validated before the values are used in a PostgREST filter. Responses are `private, no-store`.

The `useFollowingFeed` and `useProfilePosts` hooks use `useInfiniteQuery` and viewer-scoped keys. Pages flatten in server order and are deduplicated by post UUID. An Intersection Observer with a 200px root margin requests the next page, while a visible Load more/Retry button is the accessible fallback. Follow/unfollow invalidates the viewer's feed; publishing invalidates the author's profile posts/count but intentionally does not inject the author's post into their own following-only feed. Deletion removes the item from cached pages and detail cache, updates the count, then invalidates affected queries.

## Shared confirmation and toast UI

The app-level `ConfirmationProvider` exposes `useConfirmation()` for destructive and discard prompts. It renders a shared accessible Radix Alert Dialog with themed default/destructive buttons, async pending/error states, Escape/cancel behavior, and queued promise resolution. Post deletion, unfollow, profile photo removal, and discarding profile/post drafts all use this UI. Logout has no confirmation requirement. `ToastProvider` provides consistent success/error feedback with dismiss and optional action links. The runtime contains no native `alert()`, `confirm()`, or `prompt()` calls.

## API routes

| Method and route | Purpose |
| --- | --- |
| `PATCH /api/profile` | Validate and update the signed-in user's name, username, and bio |
| `POST /api/profile/avatar` | Validate, upload, and persist the signed-in user's avatar |
| `DELETE /api/profile/avatar` | Clear the signed-in user's avatar and clean up its owned asset |
| `POST /api/follows` | Create an idempotent follow relationship for the verified user |
| `DELETE /api/follows/[followingId]` | Remove only the verified user's relationship to the target |
| `POST /api/posts` | Validate optional image/text, create a post for the verified user |
| `GET /api/posts?authorId=...` | Return a cursor page of a profile's posts |
| `GET /api/posts?authorId=...&countOnly=true` | Return an exact profile post count |
| `GET /api/posts/[id]` | Return one actual post and public author |
| `DELETE /api/posts/[id]` | Delete the verified owner's post and then clean its image |
| `GET /api/feed` | Return the authenticated viewer's Following feed page |
| `PUT /api/posts/[id]/like` | Idempotently like a post as the verified user |
| `DELETE /api/posts/[id]/like` | Remove only the verified user's like |
| `GET /api/posts/[id]/replies` | Return an oldest-first cursor page and exact reply count |
| `POST /api/posts/[id]/replies` | Create a validated reply for the verified user |
| `DELETE /api/replies/[id]` | Delete only the verified user's reply |
| `GET /api/notifications` | Return the authenticated recipient's newest-first page |
| `GET /api/notifications/unread-count` | Return the exact unread notification total |
| `PATCH /api/notifications/[id]/read` | Mark one owned notification as read |
| `PATCH /api/notifications/read-all` | Mark current unread rows as read and return changed IDs |

All mutation handlers verify the session server-side, validate inputs, reject cross-origin requests, use the session-scoped Supabase client, and rely on existing RLS.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run build-storybook
npm audit
```

The Vitest suite checks server-side avatar decoding/normalization, the 3 MiB size limit, unsupported formats, and transient-versus-client query retry behavior. Builds do not create test accounts, send email, or require Cloudinary credentials when no image operation is performed. Hosted Supabase schema, RLS, triggers, SMTP, Realtime publication, and live Cloudinary cleanup require manual verification.

## Manual verification

Use your own test accounts and Supabase/Cloudinary dashboards; automated builds do not perform these external operations.

1. Sign up, follow the Gmail confirmation link, verify the app says the email is confirmed and asks you to sign in, then sign in using the registered email.
2. Try signing in before confirming. Verify the app says the email is not confirmed and offers a resend.
3. Sign in, open your profile, edit display name, username, and multiline bio, and confirm the values persist after reload.
4. Try a duplicate username (including different casing), an invalid username, and a profile update while signed out. Confirm they are rejected without changing another profile.
5. Upload a valid avatar, replace it, and remove it. Verify the Cloudinary asset lifecycle and `avatar_url`/`avatar_public_id` in Supabase. Confirm image failure and removal use the local fallback.
6. Try an oversized, malformed, SVG, or unsupported image. Confirm it is rejected and the existing avatar stays intact.
7. Create two accounts. Confirm the directory excludes the viewer, Who to follow excludes already-followed accounts, and both accounts can navigate to and follow each other.
8. Verify follower/following lists and counts, duplicate follow behavior, self-follow rejection, and notification creation by the existing database trigger.
9. Create a text post, image-only post, and text-plus-image post. Verify image size/type validation, failed-submit draft retention, database ownership, Cloudinary upload, and profile post count.
10. Verify newest-first post order, profile post lists, post details, cursor pagination with tied timestamps, and no duplicates while scrolling.
11. Delete an owned post; cancel once, confirm once, then verify the post disappears and image cleanup status is accurate. Confirm another account cannot delete it.
12. Follow and unfollow an account and verify the Following feed updates to include/remove their posts.
13. Like/unlike a post from the feed, profile, and detail page. Verify the optimistic heart/count, refresh persistence, rollback on failure, and duplicate-like constraint.
14. Reply from the detail page. Verify the author, Unicode character limit, oldest-first pagination, owner-only deletion confirmation, and count synchronization in other post views.
15. In two separate authenticated browser sessions, use Account B to follow Account A, like A's post, and reply to it. Verify A receives all three notifications and the unread badge/list updates without refreshing.
16. Open a notification, mark one notification read, and mark all as read. Verify the unread count against Supabase, including when a new event arrives during mark-all.
17. Verify notification destinations, deleted-post fallback, duplicate Realtime delivery, pagination, logout cleanup, account switching, and reconnect/focus recovery.
18. Confirm Account B cannot read or mark Account A's notifications, and cannot delete A's replies or likes.
19. Test directory, post/reply/notification layouts on mobile and desktop, both themes, keyboard confirmation behavior, and retry/load-more states.
20. Recheck session persistence, logout, protected routes, theme switching, and the Following feed empty/error states.

If notifications do not update live, first check the `supabase_realtime` publication query above. Then verify the existing notification RLS policies and the `notify_on_follow`, `notify_on_like`, and `notify_on_reply` triggers; do not disable RLS or add client-side notification inserts to troubleshoot.

## Storybook

```bash
npm run storybook
npm run build-storybook
```

Storybook examples use isolated fixtures and never seed or populate runtime Supabase data.

## Manual production deployment

Deployment is deliberately manual; no hosted database changes or application deployment are performed by this repository.

1. Choose a production Supabase project and manually verify the required tables, constraints, RLS policies, indexes, profile/notification triggers, and permissions. This local repository cannot confirm the hosted project state.
2. Set the Supabase Site URL to the production origin and add the production and local `/auth/confirm` callback URLs to the allowed redirect URLs.
3. Configure custom SMTP before enabling public signup. Supabase's default email sender is best-effort and intended for testing, not public production traffic.
4. If live notifications are required, verify that `public.notifications` is already in `supabase_realtime`. Use the guarded query earlier in this README and only run the provided `ALTER PUBLICATION` statement when the table is absent.
5. In Vercel, import the repository, configure a Node.js 22-or-newer runtime, and set the variables in the Environment variables section for Preview and Production. Keep Cloudinary credentials server-only; never add a Supabase service-role/secret key to this application.
6. Before promoting a release, run all checks above and complete the two-account manual verification list. Confirm production email delivery, authorization isolation, image upload/removal, and Realtime notifications in a staging environment.

The optional username index under `supabase/proposed_migrations/` is not applied automatically. Review existing usernames and migration impact separately before considering it.

## Demo walkthrough

Use two test accounts in separate browser sessions; the app does not seed demo content. Sign in, update a profile, follow the second account, publish a post, then use the second account to like and reply. Return to the first account to show notifications, follow lists, and the Following feed. Finish by switching themes, checking a mobile viewport, and opening Storybook for isolated component states. Never display real user data, email inboxes, environment files, or dashboard secrets.

## License

No license has been added yet.
