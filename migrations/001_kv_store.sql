create table if not exists kv_store (
  key text primary key,
  kind text not null check (kind in ('json', 'blob')),
  value_json jsonb,
  value_bytes bytea,
  mime text,
  updated_at timestamptz not null default now()
);

create index if not exists kv_store_key_prefix_idx on kv_store (key text_pattern_ops);
