# X Clone

A responsive X-inspired social application built with Next.js App Router, React, TypeScript, Tailwind CSS, TanStack Query, Supabase, and Cloudinary.

## Project status

| Area | Status |
| --- | --- |
| Authentication | Supabase email signup, confirmation, sign-in, session refresh, protected routes, and sign-out |
| Profile management | Authenticated display name, username, and bio edits; username changes preserve UUID identity |
| Avatars | Authenticated, server-signed Cloudinary upload, replacement, and removal with local silhouette fallback |
| Account discovery | Real profile suggestions and a paginated `/people` directory |
| Social graph | Follow/unfollow, profile counts, and paginated followers/following lists |
| Feed and posts | Empty timeline retained; post creation, feed, likes, and replies are out of scope |
| Notifications | Existing database follow trigger is retained; no client-side duplicate notification writes |
| Demo data | No runtime demo accounts or posts; Storybook fixtures remain isolated |

This phase uses the existing Supabase tables, constraints, RLS policies, and triggers. It does not create, drop, or alter live database objects and does not use a service-role key.

## Tech stack

- Next.js 15 App Router, React 19, TypeScript, and Tailwind CSS
- TanStack Query for viewer-scoped profile and social caches
- Supabase Auth, Postgres Data API, and `@supabase/ssr`
- Zod for profile, follow, authentication, and request validation
- Cloudinary Node SDK for server-signed avatar image operations
- Sharp for actual image decoding, validation, resizing, and re-encoding
- Storybook for isolated component examples

## Architecture

The browser uses the cookie-backed Supabase client for authenticated, RLS-protected reads. Next.js Route Handlers use the server Supabase client and verify the current user with `auth.getUser()` before mutations. The browser never supplies a profile owner ID, Cloudinary public ID, or image URL for writes.

Profile text changes use `PATCH /api/profile`. Avatar uploads and removals use `POST` and `DELETE /api/profile/avatar`. Those handlers upload or clear a database reference before attempting to remove an old Cloudinary asset. Avatar changes use conditional profile updates so concurrent uploads cannot remove an asset still referenced by the profile.

Follow changes use `POST /api/follows` and `DELETE /api/follows/[followingId]`. The existing `notify_on_follow` database trigger remains the sole creator of follow notifications.

## Project structure

```text
.
├── .storybook/                      # Storybook configuration
├── src/
│   ├── app/
│   │   ├── (main)/                   # Protected home, profile, people, and social-list pages
│   │   ├── api/                      # Authenticated profile, avatar, and follow handlers
│   │   ├── auth/confirm/             # Email token-hash verification callback
│   │   ├── auth/confirmed/           # Successful confirmation sign-in prompt
│   │   ├── login/                    # Login/signup route
│   │   └── providers.tsx             # TanStack Query and auth providers
│   ├── components/
│   │   ├── auth/                     # Login, signup, confirmation, and resend UI
│   │   ├── ui/                       # Shared button primitive
│   │   ├── AppShell.tsx              # Responsive navigation and account discovery
│   │   ├── DefaultAvatar.tsx         # Remote avatar or accessible local fallback
│   │   ├── EditProfileDialog.tsx     # Profile and avatar editing
│   │   ├── FollowButton.tsx          # Shared follow/unfollow control
│   │   └── People*.tsx               # Discovery, directory, and relationship lists
│   ├── hooks/
│   │   ├── useProfile.ts             # Viewer-scoped profile reads and mutations
│   │   └── useSocial.ts              # Discovery, counts, follow, and paginated queries
│   ├── lib/
│   │   ├── cloudinary/server.ts      # Server-only Cloudinary credentials and assets
│   │   ├── supabase/                 # Browser, server, config, and middleware clients
│   │   ├── avatar-validation.ts      # Image decoding and format/size checks
│   │   └── profile-schema.ts         # Shared profile/follow validation
│   ├── middleware.ts                 # Session refresh and protected route matcher
│   ├── stories/                      # Storybook stories and isolated fixtures
│   └── types/database.types.ts       # Typed profile and follow projections
├── supabase/proposed_migrations/      # Optional, unexecuted schema proposal
├── DECISIONS.md                      # Architecture decisions and tradeoffs
├── .env.example                      # Placeholder-only configuration
└── package.json
```

## Local setup

Requirements: Node.js and npm.

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your public Supabase project configuration.
3. Configure the three Cloudinary variables below to enable avatar operations. The app's text profile and authentication features continue to work if Cloudinary is not configured.
4. Install and start the app:

   ```bash
   npm install
   npm run dev
   ```

5. Visit [http://localhost:3000](http://localhost:3000).

Never put a Supabase secret/service-role key or Cloudinary API secret in a `NEXT_PUBLIC_*` variable. Do not commit `.env`, `.env.local`, or other local environment files. `.gitignore` excludes them; only the placeholder `.env.example` is tracked.

## Environment variables

| Variable | Required for | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Auth and data | Browser/server |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Auth and data | Browser/server |
| `CLOUDINARY_CLOUD_NAME` | Avatar upload/removal | Server only |
| `CLOUDINARY_API_KEY` | Avatar upload/removal | Server only |
| `CLOUDINARY_API_SECRET` | Avatar upload/removal | Server only |

Cloudinary operations fail with an actionable configuration error when credentials are missing. Login, discovery reads, follow operations, and text-only profile edits do not depend on Cloudinary.

## Email confirmation

The Supabase Confirm signup email must link to the app callback with `token_hash` and `type=email`:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email">
  Confirm your email
</a>
```

`/auth/confirm` verifies the token with Supabase. On success, the temporary verification session is cleared and the user is sent to `/auth/confirmed`, which asks them to sign in with their registered email. If a link is expired, already used, or otherwise invalid, the app explains that it could not verify the link and offers sign-in/resend options. If sign-in reports `email_not_confirmed`, the UI explicitly says the account is not confirmed and offers a resend. The app does not infer confirmation from an expired link.

## Supabase assumptions

The application expects the existing `public.profiles`, `public.follows`, `public.posts`, `public.likes`, `public.replies`, and `public.notifications` tables described in the project brief. Existing RLS rules allow authenticated profile reads, self-profile edits on permitted columns, and ownership-scoped follow inserts/deletes.

The `handle_new_user()` trigger creates profiles. The `create_social_notification()` trigger creates follow notifications. The app never creates a duplicate profile or notification, calls a trigger through RPC, changes RLS, or updates restricted timestamps.

The existing schema also grants authenticated users column-level updates for `avatar_url` and `avatar_public_id`. This application only changes those fields through the server-side Cloudinary workflow and never accepts them from profile-edit requests. The existing grant does not, by itself, prevent a separately written Supabase client from attempting direct updates; enforcing Cloudinary-only writes across every possible client would require a separately reviewed database permission design. No RLS or permission changes are included here.

### Optional case-insensitive username constraint

The profile update endpoint checks case-insensitive username conflicts and handles PostgreSQL error `23505`. The existing unique username constraint may remain case-sensitive, and authenticated database writes outside this API could bypass its pre-check. The optional proposed migration at [`supabase/proposed_migrations/username_case_insensitive_unique.sql`](./supabase/proposed_migrations/username_case_insensitive_unique.sql) adds a unique index on `lower(username)` to enforce this invariant for all database write paths. It is not applied automatically; first resolve any existing case-insensitive duplicates, then review and apply it manually if desired.

## Profile and social behavior

- `/u/[handle]` shows a real profile, join date, database follower/following counts, and an owner-only Edit profile action.
- Profile edits accept only display name, normalized username, and bio. The current user's UUID remains the stable identity after a username change.
- `/u/[handle]/followers` and `/u/[handle]/following` use the correct `follows` direction, batch profile reads, and paginate results.
- `/people` displays registered accounts (excluding the viewer), stable newest-first ordering, batched follow state, and load-more pagination.
- The right sidebar shows up to five newest accounts not already followed. It contains no seeded/demo accounts or email/auth metadata.
- Follow/unfollow uses optimistic status and count updates with rollback on request failure. Duplicate follow requests are idempotent; database triggers remain responsible for notifications.
- The home timeline remains empty and the composer remains disabled until post/feed APIs are implemented.

## Avatar lifecycle

1. The browser previews a selected JPEG, PNG, or WebP locally; nothing is uploaded until Save.
2. The Node.js Route Handler authenticates the user, checks the request origin, enforces the 3 MB limit, decodes the actual image with Sharp, and re-encodes a 400 × 400 WebP.
3. The server uploads to a generated ID under `x-clone/avatars/{userId}/...` using the Cloudinary SDK and stores Cloudinary's returned `secure_url` and `public_id`.
4. A conditional profile update ensures concurrent edits cannot delete an asset still referenced by the profile. If the database update fails, the new asset is removed on a best-effort basis.
5. Only after a successful database update is the previous, user-namespaced asset removed. Cleanup failures return a visible warning; credentials and request contents are not logged.
6. Removal clears the profile references first, then attempts to delete the verified owned asset. The UI displays the local neutral silhouette when no avatar exists or an image fails to load.

No Supabase Storage, unsigned Cloudinary upload, remote URL import, or browser-visible Cloudinary secret is used.

## API routes

| Method and route | Purpose |
| --- | --- |
| `PATCH /api/profile` | Validate and update the signed-in user's name, username, and bio |
| `POST /api/profile/avatar` | Validate, upload, and persist the signed-in user's avatar |
| `DELETE /api/profile/avatar` | Clear the signed-in user's avatar and clean up its owned asset |
| `POST /api/follows` | Create an idempotent follow relationship for the verified user |
| `DELETE /api/follows/[followingId]` | Remove only the verified user's relationship to the target |

All mutation handlers verify the session server-side, validate inputs, reject cross-origin requests, use the session-scoped Supabase client, and rely on existing RLS.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run build-storybook
```

This repository currently has no `lint` script. The other commands can be run locally; builds do not create test accounts, send email, or require Cloudinary credentials when no image operation is performed.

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
9. Test directory and profile lists on mobile and desktop, both themes, keyboard dialog behavior, and retry/load-more states.
10. Recheck session persistence, logout, protected routes, theme switching, and the empty home timeline.

## Storybook

```bash
npm run storybook
npm run build-storybook
```

Storybook examples use isolated fixtures and never seed or populate runtime Supabase data.

## License

No license has been added yet.
