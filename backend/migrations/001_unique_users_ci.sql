-- Enforce case-insensitive uniqueness for usernames and emails on public.users
-- Run this migration in your Supabase SQL Editor or migration runner.

CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_unique
  ON public.users (LOWER(username))
  WHERE username IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique
  ON public.users (LOWER(email))
  WHERE email IS NOT NULL;
