-- Record of the buyer's consent to immediate digital delivery (additive).
alter table orders add column if not exists withdrawal_consent_at timestamptz;
alter table orders add column if not exists withdrawal_consent_text text;
