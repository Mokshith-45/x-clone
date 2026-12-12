# X Clone

A responsive Twitter-style social app MVP built with Next.js. The repository is currently at the UI-demo stage: screens use mock data, and demo interactions are stored in the browser. Supabase is the planned database platform; production authentication, database access, and real-time features have not been connected yet.

> This is an independent learning project and is not affiliated with X Corp.

## Current status

| Area | Status |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript, and Tailwind CSS |
| UI | Home feed, profile, post detail/replies, notifications, and login/sign-up demo screens |
| Design system | Initial theme and UI primitives; full shadcn/ui customization and required state coverage remain |
| Demo interactions | Create and delete posts, like posts, reply, follow, and choose a local image preview |
| Demo state | TanStack Query with mock data and browser `localStorage`; data is local to the browser |
| Component docs | Storybook is configured with initial component and theme stories |
| Backend and database | Supabase is planned; no live integration or schema migrations yet |
| Deployment | Not configured in this repository yet |

The login and sign-up screens are visual demos, not real authentication. The notification feed is mock data. Image selection creates a local preview; it does not upload an image to a storage provider.

## Technology

- **Frontend:** Next.js App Router, React, TypeScript, Tailwind CSS
- **Components:** reusable React components with a small themed UI primitive set
- **Data/state:** TanStack Query
- **Component documentation:** Storybook
- **Planned backend/database:** Supabase (Postgres; Supabase Auth can be integrated with it)

The project brief also calls for a documented design system, complete feature flows, deployment, and decisions about backend execution, real-time notifications, and image hosting. Those items are not represented as completed here; see [Project structure](#project-structure) and [Next steps](#next-steps).

## Architecture

```mermaid
flowchart LR
    Browser[Browser]
    Next[Next.js App Router<br/>UI and routes]
    Demo[TanStack Query<br/>mock data and localStorage]
    Supabase[Supabase<br/>Postgres and Auth<br/>(planned)]
    Realtime[Real-time notifications<br/>provider undecided]
    Images[Image hosting<br/>provider undecided]

    Browser --> Next
    Next --> Demo
    Next -. future data/auth integration .-> Supabase
    Supabase -. future notification integration .-> Realtime
    Next -. future image uploads .-> Images
```

Solid arrows show the current UI-demo path. Dashed arrows are planned integrations; the real-time and image-hosting services have not been selected.

## Project structure

```text
.
├── .storybook/                 # Storybook setup
├── src/
│   ├── app/                    # Next.js routes and app-level providers
│   ├── components/             # Shared UI and feature components
│   │   └── ui/                 # Reusable UI primitives
│   ├── data/                   # Demo/mock data
│   ├── hooks/                  # Client state and query hooks
│   ├── services/               # Current local demo persistence; future data access
│   ├── stories/                # Storybook stories
│   └── types/                  # Shared TypeScript types
├── supabase/
│   ├── functions/              # Reserved for Supabase Edge Functions, if needed
│   ├── migrations/             # Database schema migrations (none created yet)
│   └── README.md               # Supabase setup and schema status
├── DECISIONS.md                # Architecture decision log and open decisions
├── .env.example                # Names of optional local Supabase variables
└── package.json
```

Supabase provides the planned managed backend services, so this UI-demo scaffold does not add a separate Express server. Keep database changes in versioned migrations under `supabase/migrations/`. Add server-side functions only when a feature needs trusted server logic; do not put privileged keys in browser code.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No Supabase project or environment variables are required for the current mock-data demo.

To run Storybook:

```bash
npm run storybook
```

Storybook is available at [http://localhost:6006](http://localhost:6006).

To create a production build:

```bash
npm run build
```

## Supabase setup (planned)

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill in the project URL and public client key.
3. Add the Supabase client dependency and implement the client/server integration when replacing the demo data layer.
4. Create and review SQL migrations in `supabase/migrations/`; enable Row Level Security and policies before exposing tables to the client.

The current app does not read these environment variables yet. The public client key is intended for browser use only with appropriate database policies. Never expose a Supabase service-role/secret key in a `NEXT_PUBLIC_*` variable or commit real credentials.

## MVP scope and next steps

The target MVP in the project brief includes accounts, profiles, posting, follows, a feed, likes, replies, and real-time notifications. The current UI is a starting point, not a claim that those features are deployed or backed by real user accounts.

1. Research and record the open decisions in [DECISIONS.md](./DECISIONS.md).
2. Design the Supabase schema for profiles, posts, follows, likes, replies, and notifications; add migrations and Row Level Security policies.
3. Integrate Supabase authentication and replace local demo persistence with real data access.
4. Complete and test feature flows, loading/empty/error states, responsive and accessible UI, and Storybook coverage.
5. Deploy the app and Storybook, then document the live architecture and demo setup.

## License

No license has been added yet. Add one before distributing or accepting contributions under an open-source license.
