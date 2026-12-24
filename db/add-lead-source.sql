-- Adds lead source tracking to an existing registrations table. Safe to run more than once.
alter table public.registrations
  add column if not exists partner_code text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists referrer text;
