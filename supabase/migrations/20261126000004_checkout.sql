-- Phase 3 (additive): one-time checkout fulfilment.
alter table orders add column if not exists receipt_url text;

create table if not exists checkout_attempts (
  id bigint generated always as identity primary key,
  customer_id uuid not null references customers(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists checkout_attempts_idx on checkout_attempts(customer_id, created_at);
alter table checkout_attempts enable row level security;  -- no policies: server only

-- Writes the order, its item and the entitlement to match Stripe's current state, in one
-- transaction. Safe to call any number of times. Returns true when the order has just become paid.
create or replace function apply_checkout_state(
  p_session text, p_payment_intent text, p_customer uuid, p_product uuid, p_price uuid,
  p_amount int, p_tax int, p_currency text, p_status text, p_grant boolean, p_receipt text
) returns boolean language plpgsql as $$
declare v_order uuid; v_old text;
begin
  perform pg_advisory_xact_lock(hashtext(p_session));
  select id, status into v_order, v_old from orders where stripe_checkout_session_id = p_session;

  if v_order is null then
    insert into orders (customer_id, stripe_checkout_session_id, stripe_payment_intent_id,
                        amount_total, tax_amount, currency, status, receipt_url)
    values (p_customer, p_session, p_payment_intent, p_amount, p_tax, p_currency, p_status, p_receipt)
    returning id into v_order;
    insert into order_items (order_id, product_id, price_id, quantity, amount)
    values (v_order, p_product, p_price, 1, p_amount);
  else
    update orders set status = p_status,
      stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id),
      receipt_url = coalesce(p_receipt, receipt_url)
    where id = v_order;
  end if;

  if p_grant then
    insert into entitlements (customer_id, product_id, order_id)
    values (p_customer, p_product, v_order)
    on conflict (order_id, product_id) where order_id is not null
    do update set status = 'active', revoked_at = null;
  else
    update entitlements set status = 'revoked', revoked_at = coalesce(revoked_at, now())
    where order_id = v_order and status = 'active';
  end if;

  return p_status = 'paid' and (v_old is null or v_old in ('pending', 'failed'));
end $$;

revoke all on function apply_checkout_state(text, text, uuid, uuid, uuid, int, int, text, text, boolean, text)
  from public, anon, authenticated;
grant execute on function apply_checkout_state(text, text, uuid, uuid, uuid, int, int, text, text, boolean, text)
  to service_role;
