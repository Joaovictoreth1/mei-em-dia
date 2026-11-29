create table if not exists public.transactions (
  id text primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 70),
  kind text not null check (kind in ('entrada', 'saida')),
  cents integer not null check (cents > 0),
  category text not null,
  method text not null check (method in ('Pix', 'Dinheiro')),
  date date not null,
  created_at timestamptz not null default now()
);
create index if not exists transactions_owner_date_idx on public.transactions (owner, date desc, created_at desc);
alter table public.transactions enable row level security;
create policy "Visualizar lançamentos próprios" on public.transactions for select to authenticated using (auth.uid() = owner);
create policy "Inserir lançamentos próprios" on public.transactions for insert to authenticated with check (auth.uid() = owner);

create table if not exists public.das_payments (
  owner uuid not null references auth.users(id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  primary key (owner, month)
);
alter table public.das_payments enable row level security;
create policy "Visualizar guias próprias" on public.das_payments for select to authenticated using (auth.uid() = owner);
create policy "Registrar guias próprias" on public.das_payments for insert to authenticated with check (auth.uid() = owner);

grant select, insert on public.transactions, public.das_payments to authenticated;
