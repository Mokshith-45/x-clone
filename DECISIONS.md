# Architecture decision log

This log records choices for the Twitter Clone MVP described in the project brief. Open decisions remain explicitly pending until researched and confirmed.

## 1. Database

- **Status:** Selected
- **Choice:** Supabase Postgres.
- **Reason:** Supabase was selected by the project owner for this stage. A comparison with the other database options and the detailed rationale remain to be documented.
- **Alternatives considered:** Neon Postgres and MongoDB Atlas are named in the brief, but have not been evaluated for this project.

## 2. Backend execution model

- **Status:** Pending research
- **Options:** An always-on Node.js/Express server, or a serverless approach using suitable managed functions.
- **Decision and reasoning:** To be completed after comparing deployment requirements, operating costs, and the needs of the MVP.

## 3. Authentication

- **Status:** Pending implementation
- **Expected direction:** Supabase Auth is the option associated with the selected Supabase database in the brief.
- **Decision and reasoning:** Confirm session handling and how authenticated identity will be verified by any server-side operations before implementation.

## 4. Real-time notifications

- **Status:** Pending research
- **Options:** Evaluate Socket.io and suitable Supabase real-time capabilities against the selected backend and hosting approach.
- **Decision and reasoning:** To be completed after confirming hosting compatibility and notification requirements.

## 5. Image hosting

- **Status:** Pending research
- **Options:** Cloudinary or Cloudflare Images, as listed in the brief.
- **Decision and reasoning:** To be completed after comparing upload flows, delivery, and free-tier limits. No image service is connected.

## Design system and other significant choices

- **Status:** To be documented
- Record the theme tokens, accessibility considerations, and rationale as the visual system is reviewed and finalized.
