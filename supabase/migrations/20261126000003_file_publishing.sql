-- Phase 2 (additive): separate "uploaded" from "published", allow withdrawing a bad version.
alter table product_files add column if not exists published_at timestamptz;
alter table product_files add column if not exists withdrawn boolean not null default false;

create index if not exists download_events_entitlement_idx on download_events(entitlement_id, created_at);

-- Atomically make one file the active version (the unique index allows only one).
create or replace function publish_product_file(p_file uuid, p_updates boolean)
returns void language plpgsql as $$
declare v_product uuid;
begin
  select product_id into v_product from product_files where id = p_file and not withdrawn for update;
  if v_product is null then raise exception 'file not found'; end if;
  update product_files set is_active = false where product_id = v_product and is_active and id <> p_file;
  update product_files
     set is_active = true, buyers_get_updates = p_updates, published_at = coalesce(published_at, now())
   where id = p_file;
end $$;

-- Server (service role) only.
revoke all on function publish_product_file(uuid, boolean) from public, anon, authenticated;
grant execute on function publish_product_file(uuid, boolean) to service_role;
