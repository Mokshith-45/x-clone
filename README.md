# X Clone

A responsive X-inspired social app MVP built with Next.js, TypeScript, Tailwind CSS, TanStack Query, and Supabase Auth.

## Phase 1 status

| Area | Status |
| --- | --- |
| Authentication | Supabase email signup/sign-in, email confirmation, resend flow, and sign-out are implemented |
| Sessions | `@supabase/ssr` cookie sessions with `src/middleware.ts` refresh and protected-route checks |
| User identity | Authenticated profile data is read from `public.profiles` under existing RLS policies |
| Avatars | Uses the stored avatar URL or a local neutral silhouette fallback |
| Social features | Feed, posting, follows, likes, replies, and notifications are intentionally not connected yet |
| Demo data | Removed from runtime; isolated static examples remain under `src/stories/fixtures.ts` |
| Deployment | Not configured in this repository |

This phase does not create database tables or migrations. It assumes the Supabase schema, RLS policies, profile-creation trigger, and notification triggers described in the project brief already exist. No service-role key is used.

## Tech stack

- Next.js 15 App Router, React, TypeScript, and Tailwind CSS
- TanStack Query for authenticated profile caching
- Supabase Auth, Postgres Data API, and `@supabase/ssr`
- Zod for signup, sign-in, and resend input validation
- Storybook for isolated component examples

## Architecture

```mermaid
flowchart LR
    Browser[Browser]
    Next[Next.js App Router]
    Middleware[Next.js middleware.ts<br/>refreshes and verifies cookies]
    Auth[Supabase Auth]
    Profiles[Supabase Postgres<br/>profiles with existing RLS]
    Stories[Separate Storybook build<br/>isolated fixtures]

    Browser --> Next
    Next --> Middleware
    Middleware --> Auth
    Next --> Auth
    Next --> Profiles
```

The browser and server use separate Supabase clients backed by the same cookie session. Middleware verifies the user before protected routes continue. Profile reads use the authenticated user's session and existing RLS policies.

## Project structure

```text
.
├── .storybook/                      # Storybook configuration
├── src/
│   ├── app/
│   │   ├── (main)/                   # Protected home, profile, post, notifications routes
│   │   ├── auth/confirm/             # Email token-hash verification callback
│   │   ├── login/                    # Login/signup route
│   │   ├── layout.tsx                # Global styles and providers
│   │   └── providers.tsx             # Query and auth providers
│   ├── middleware.ts                 # Supabase session refresh and route guards
│   ├── components/
│   │   ├── auth/                     # Login, signup, confirmation and resend UI
│   │   ├── ui/                       # Shared UI primitives
│   │   ├── AppShell.tsx              # Authenticated navigation and account identity
│   │   └── DefaultAvatar.tsx         # Stored avatar or neutral fallback
│   ├── contexts/auth-context.tsx     # Shared verified client auth state
│   ├── hooks/useProfile.ts           # User-scoped profile queries
│   ├── lib/supabase/                 # Browser, server, config and middleware clients
│   ├── stories/                      # Storybook stories and isolated fixtures
│   └── types/database.types.ts       # Phase 1 profile table projection
├── DECISIONS.md                      # Architecture decisions
├── .env.example                      # Placeholder-only configuration
└── package.json
```

## Local setup

Requirements: Node.js and npm.

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the base project URL and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the public publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` name is also supported.
3. Install dependencies and start Next.js:

   ```bash
   npm install
   npm run dev
   ```

4. Visit [http://localhost:3000](http://localhost:3000).

Do not use a secret or service-role key in any `NEXT_PUBLIC_*` variable. Local environment files are ignored by Git; commit only the placeholder `.env.example`.

## Supabase Auth dashboard setup

Email confirmation must remain enabled. Add these allowed redirect URLs under **Authentication → URL Configuration**:

- `http://localhost:3000/auth/confirm`
- `https://<your-deployed-domain>/auth/confirm`

Set the project Site URL to the canonical deployed origin when deploying. The application supplies the current app origin as `emailRedirectTo`.

For **Authentication → Email → Confirm signup**, use a token-hash link that points directly to the app callback:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email">
  Confirm your email
</a>
```

The callback at `/auth/confirm` validates `token_hash` with Supabase `verifyOtp` (`type: "email"`), establishes the cookie session, and redirects to `/home`. Invalid, expired, or used links return to sign-in with an option to request another confirmation email. No redirect destination is accepted from callback parameters.

## Current feature boundaries

- Authenticated routes: `/home`, `/notifications`, `/u/[handle]`, and `/post/[id]`.
- Signup metadata sends `display_name`; the existing database trigger owns profile creation and username generation.
- The app reads the stored profile username and does not create or repair profiles from the browser.
- Home, notifications, and post detail show honest empty/unavailable states until later backend phases.
- Profile routes read real profile fields; follower counts and social data are not fabricated.
- Storybook fixtures are isolated and do not feed app routes.

The typed Supabase schema currently covers the read-only profile projection used in this phase. Full generated types for the other tables remain a follow-up because the provided public key cannot access schema introspection; no secret key was requested or used. Generate full database types from the project schema before adding queries or mutations for other tables.

## Checks

```bash
npx tsc --noEmit
npm run build
npm run build-storybook
```

The repository does not currently define an `npm run lint` script.

## Manual authentication checks

Using your own test email and the dashboard configuration above:

1. Sign up with a display name, valid email, and matching passwords of at least eight characters.
2. Confirm signup opens the email confirmation state without granting access to `/home`.
3. Use the confirmation link and verify that it returns to `/home`; refresh and confirm the session remains active.
4. Sign out, then verify `/home` redirects to `/login`.
5. Try invalid credentials and an expired or reused confirmation link; verify the UI shows an error and offers a resend path.

Automated builds do not send email or create accounts. Real signup, resend, and confirmation delivery must be checked manually in the configured Supabase project.

## License

No license has been added yet.
