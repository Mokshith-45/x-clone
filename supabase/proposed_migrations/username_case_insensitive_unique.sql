-- PROPOSAL ONLY: resolve existing case-insensitive duplicates before applying.
-- Adds a database-wide username invariant beyond the application's pre-check.
CREATE UNIQUE INDEX profiles_username_lower_uidx
  ON public.profiles (lower(username));
