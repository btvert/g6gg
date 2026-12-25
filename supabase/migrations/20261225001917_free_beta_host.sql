-- Free beta image hosting accounts do not have a Stripe receipt.
alter table public.g6_hosts alter column checkout_id drop not null;
