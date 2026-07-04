create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;

do $$
begin
  create type public.expense_purpose as enum (
    'needs',
    'wants',
    'financial',
    'investment',
    'taxes',
    'gifts',
    'business'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.expense_frequency as enum (
    'daily',
    'weekly',
    'monthly',
    'quarterly',
    'half_yearly',
    'yearly',
    'custom',
    'one_time'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.essentiality_level as enum (
    'essential',
    'important',
    'discretionary'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.allocation_type as enum (
    'none',
    'annual',
    'custom'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.budget_scope as enum (
    'overall',
    'purpose',
    'category',
    'subcategory'
  );
exception
  when duplicate_object then null;
end $$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.normalize_expense_allocation()
returns trigger
language plpgsql
as $$
declare
  computed_months integer;
begin
  if new.amount < 0 then
    raise exception 'Expense amount cannot be negative';
  end if;

  if new.frequency <> 'one_time' and new.frequency is null then
    raise exception 'Recurring expenses require a frequency';
  end if;

  if new.allocation_type = 'none' then
    new.allocation_months := null;
    new.allocation_start := null;
    new.allocation_end := null;
    new.monthly_allocated_amount := null;
  elsif new.allocation_type = 'annual' then
    computed_months := 12;
    if new.allocation_start is not null and new.allocation_end is not null and new.allocation_end <= new.allocation_start then
      raise exception 'Allocation end must be after start';
    end if;
    new.allocation_months := computed_months;
    new.monthly_allocated_amount := round(new.amount / computed_months, 2);
  elsif new.allocation_type = 'custom' then
    if new.allocation_months is null or new.allocation_months <= 0 then
      raise exception 'Allocation months must be greater than zero';
    end if;
    if new.allocation_start is null or new.allocation_end is null then
      raise exception 'Allocation start and end are required for custom allocations';
    end if;
    if new.allocation_end <= new.allocation_start then
      raise exception 'Allocation end must be after start';
    end if;
    new.monthly_allocated_amount := round(new.amount / new.allocation_months, 2);
  end if;

  return new;
end;
$$;

create or replace function public.refresh_expense_search_document()
returns trigger
language plpgsql
as $$
declare
  category_name text;
  subcategory_name text;
begin
  select name into category_name from public.categories where id = new.category_id;
  select name into subcategory_name from public.subcategories where id = new.subcategory_id;

  new.search_document := to_tsvector(
    'simple',
    concat_ws(
      ' ',
      coalesce(new.purpose, ''),
      coalesce(category_name, ''),
      coalesce(subcategory_name, ''),
      coalesce(new.custom_subcategory, ''),
      coalesce(new.merchant, ''),
      coalesce(new.notes, ''),
      coalesce(new.payment_method, '')
    )
  );
  return new;
end;
$$;

create or replace function public.run_safe_analytics_sql(sql_query text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized text := lower(btrim(sql_query));
  payload jsonb;
begin
  if normalized !~ '^select\s' then
    raise exception 'Only select statements are allowed';
  end if;

  if normalized like '%;%' then
    raise exception 'Multiple statements are not allowed';
  end if;

  if normalized ~ '\b(insert|update|delete|drop|alter|create|truncate|grant|revoke)\b' then
    raise exception 'Write operations are not allowed';
  end if;

  if normalized like '%auth.%' or normalized like '%pg_catalog.%' then
    raise exception 'Forbidden schema reference';
  end if;

  if normalized !~ '\bfrom\s+(expenses|expense_rollup|categories|subcategories|tags|budgets|assets|expense_tags|users)\b' then
    raise exception 'Query must read from an allowlisted relation';
  end if;

  execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (%s) t', sql_query) into payload;
  return payload;
end;
$$;

grant execute on function public.run_safe_analytics_sql(text) to authenticated;

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email citext unique,
  full_name text,
  avatar_url text,
  default_currency text not null default 'INR',
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete cascade,
  purpose public.expense_purpose not null,
  slug text not null,
  name text not null,
  is_system boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_user_scope_check check (is_system = true or user_id is not null)
);

create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  slug text not null,
  name text not null,
  is_system boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subcategories_user_scope_check check (is_system = true or user_id is not null)
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name citext not null,
  color text not null default '#0f766e',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  scope public.budget_scope not null default 'overall',
  purpose public.expense_purpose,
  category_id uuid references public.categories (id) on delete set null,
  subcategory_id uuid references public.subcategories (id) on delete set null,
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  period_start date not null,
  period_end date not null,
  rollover boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_period_order check (period_end >= period_start)
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  asset_type text not null,
  current_value numeric(14, 2) not null default 0 check (current_value >= 0),
  purchase_value numeric(14, 2) check (purchase_value is null or purchase_value >= 0),
  quantity numeric(14, 4) not null default 1,
  acquired_on date,
  maturity_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  date date not null,
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  purpose public.expense_purpose not null,
  category_id uuid not null references public.categories (id) on delete restrict,
  subcategory_id uuid not null references public.subcategories (id) on delete restrict,
  custom_subcategory text,
  merchant text,
  payment_method text,
  frequency public.expense_frequency not null default 'one_time',
  essentiality public.essentiality_level not null default 'essential',
  planned boolean not null default false,
  shared boolean not null default false,
  allocation_type public.allocation_type not null default 'none',
  allocation_months integer,
  allocation_start date,
  allocation_end date,
  monthly_allocated_amount numeric(14, 2),
  asset_life_months integer,
  notes text,
  search_document tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expense_allocation_months_check check (allocation_months is null or allocation_months > 0),
  constraint expense_asset_life_check check (asset_life_months is null or asset_life_months > 0),
  constraint expense_custom_subcategory_check check (custom_subcategory is null or length(trim(custom_subcategory)) > 0)
);

create table if not exists public.expense_tags (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (expense_id, tag_id)
);

create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);
create index if not exists expenses_user_amount_idx on public.expenses (user_id, amount desc);
create index if not exists expenses_user_category_idx on public.expenses (user_id, category_id);
create index if not exists expenses_user_subcategory_idx on public.expenses (user_id, subcategory_id);
create index if not exists expenses_user_frequency_idx on public.expenses (user_id, frequency);
create index if not exists expenses_user_payment_idx on public.expenses (user_id, payment_method);
create index if not exists expenses_search_document_idx on public.expenses using gin (search_document);
create index if not exists expenses_merchant_trgm_idx on public.expenses using gin (merchant gin_trgm_ops);
create index if not exists expenses_notes_trgm_idx on public.expenses using gin (notes gin_trgm_ops);
create index if not exists tags_user_name_idx on public.tags (user_id, name);
create index if not exists categories_system_lookup_idx on public.categories (purpose, slug);
create index if not exists subcategories_lookup_idx on public.subcategories (category_id, slug);

create unique index if not exists categories_system_slug_unique on public.categories (slug) where is_system;
create unique index if not exists categories_user_slug_unique on public.categories (user_id, slug) where not is_system;
create unique index if not exists subcategories_system_slug_unique on public.subcategories (category_id, slug) where is_system;
create unique index if not exists subcategories_user_slug_unique on public.subcategories (user_id, slug) where not is_system;
create unique index if not exists tags_user_lower_name_unique on public.tags (user_id, lower(name));

alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.tags enable row level security;
alter table public.budgets enable row level security;
alter table public.assets enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_tags enable row level security;

create policy "Users can read own profile" on public.users
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.users
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "Read system or own categories" on public.categories
  for select using (is_system or auth.uid() = user_id);

create policy "Create custom categories" on public.categories
  for insert with check (not is_system and auth.uid() = user_id);

create policy "Update custom categories" on public.categories
  for update using (not is_system and auth.uid() = user_id) with check (not is_system and auth.uid() = user_id);

create policy "Delete custom categories" on public.categories
  for delete using (not is_system and auth.uid() = user_id);

create policy "Read system or own subcategories" on public.subcategories
  for select using (is_system or auth.uid() = user_id);

create policy "Create custom subcategories" on public.subcategories
  for insert with check (not is_system and auth.uid() = user_id);

create policy "Update custom subcategories" on public.subcategories
  for update using (not is_system and auth.uid() = user_id) with check (not is_system and auth.uid() = user_id);

create policy "Delete custom subcategories" on public.subcategories
  for delete using (not is_system and auth.uid() = user_id);

create policy "Users can manage own tags" on public.tags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own budgets" on public.budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own assets" on public.assets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own expenses" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can manage own expense tags" on public.expense_tags
  for all using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and e.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and e.user_id = auth.uid()
    )
  );

create trigger users_touch_updated_at
before update on public.users
for each row execute function public.touch_updated_at();

create trigger categories_touch_updated_at
before update on public.categories
for each row execute function public.touch_updated_at();

create trigger subcategories_touch_updated_at
before update on public.subcategories
for each row execute function public.touch_updated_at();

create trigger tags_touch_updated_at
before update on public.tags
for each row execute function public.touch_updated_at();

create trigger budgets_touch_updated_at
before update on public.budgets
for each row execute function public.touch_updated_at();

create trigger assets_touch_updated_at
before update on public.assets
for each row execute function public.touch_updated_at();

create trigger expenses_touch_updated_at
before update on public.expenses
for each row execute function public.touch_updated_at();

create trigger expenses_normalize_allocation
before insert or update on public.expenses
for each row execute function public.normalize_expense_allocation();

create trigger expenses_refresh_search_document
before insert or update on public.expenses
for each row execute function public.refresh_expense_search_document();

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.categories (purpose, slug, name, is_system, sort_order)
values
  ('needs', 'housing', 'Housing', true, 1),
  ('needs', 'utilities', 'Utilities', true, 2),
  ('needs', 'food', 'Food', true, 3),
  ('needs', 'transportation', 'Transportation', true, 4),
  ('needs', 'healthcare', 'Healthcare', true, 5),
  ('needs', 'education', 'Education', true, 6),
  ('needs', 'household', 'Household', true, 7),
  ('needs', 'personal-care', 'Personal Care', true, 8),
  ('wants', 'dining-out', 'Dining Out', true, 1),
  ('wants', 'entertainment', 'Entertainment', true, 2),
  ('wants', 'shopping', 'Shopping', true, 3),
  ('wants', 'electronics', 'Electronics', true, 4),
  ('wants', 'fashion', 'Fashion', true, 5),
  ('wants', 'sports', 'Sports', true, 6),
  ('wants', 'travel', 'Travel', true, 7),
  ('wants', 'gaming', 'Gaming', true, 8),
  ('wants', 'decor', 'Decor', true, 9),
  ('wants', 'beauty', 'Beauty', true, 10),
  ('wants', 'pets', 'Pets', true, 11),
  ('wants', 'hobbies', 'Hobbies', true, 12),
  ('wants', 'other', 'Other', true, 13),
  ('financial', 'savings', 'Savings', true, 1),
  ('financial', 'emergency-fund', 'Emergency Fund', true, 2),
  ('financial', 'loan-repayment', 'Loan Repayment', true, 3),
  ('financial', 'credit-card-payment', 'Credit Card Payment', true, 4),
  ('financial', 'transfer', 'Transfer', true, 5),
  ('financial', 'other', 'Other', true, 6),
  ('investment', 'stocks', 'Stocks', true, 1),
  ('investment', 'mutual-funds', 'Mutual Funds', true, 2),
  ('investment', 'etf', 'ETF', true, 3),
  ('investment', 'gold', 'Gold', true, 4),
  ('investment', 'crypto', 'Crypto', true, 5),
  ('investment', 'fd', 'FD', true, 6),
  ('investment', 'bonds', 'Bonds', true, 7),
  ('investment', 'ppf', 'PPF', true, 8),
  ('investment', 'nps', 'NPS', true, 9),
  ('investment', 'other', 'Other', true, 10),
  ('taxes', 'taxes', 'Taxes', true, 1),
  ('gifts', 'gifts', 'Gifts', true, 1),
  ('business', 'business', 'Business', true, 1)
on conflict do nothing;

with seed(category_slug, slug, name, sort_order) as (
  values
    ('housing', 'rent', 'Rent', 1),
    ('housing', 'maintenance', 'Maintenance', 2),
    ('housing', 'repairs', 'Repairs', 3),
    ('housing', 'furniture', 'Furniture', 4),
    ('housing', 'appliances', 'Appliances', 5),
    ('housing', 'other', 'Other', 6),
    ('utilities', 'electricity', 'Electricity', 1),
    ('utilities', 'water', 'Water', 2),
    ('utilities', 'gas', 'Gas', 3),
    ('utilities', 'internet', 'Internet', 4),
    ('utilities', 'mobile', 'Mobile', 5),
    ('utilities', 'other', 'Other', 6),
    ('food', 'groceries', 'Groceries', 1),
    ('food', 'milk', 'Milk', 2),
    ('food', 'vegetables', 'Vegetables', 3),
    ('food', 'fruits', 'Fruits', 4),
    ('food', 'essentials', 'Essentials', 5),
    ('food', 'other', 'Other', 6),
    ('transportation', 'fuel', 'Fuel', 1),
    ('transportation', 'metro', 'Metro', 2),
    ('transportation', 'cab', 'Cab', 3),
    ('transportation', 'parking', 'Parking', 4),
    ('transportation', 'vehicle-maintenance', 'Vehicle Maintenance', 5),
    ('transportation', 'other', 'Other', 6),
    ('healthcare', 'doctor', 'Doctor', 1),
    ('healthcare', 'medicines', 'Medicines', 2),
    ('healthcare', 'tests', 'Tests', 3),
    ('healthcare', 'insurance', 'Insurance', 4),
    ('healthcare', 'gym', 'Gym', 5),
    ('healthcare', 'other', 'Other', 6),
    ('education', 'tuition', 'Tuition', 1),
    ('education', 'books', 'Books', 2),
    ('education', 'courses', 'Courses', 3),
    ('education', 'exams', 'Exams', 4),
    ('education', 'other', 'Other', 5),
    ('household', 'cleaning', 'Cleaning', 1),
    ('household', 'kitchen', 'Kitchen', 2),
    ('household', 'laundry', 'Laundry', 3),
    ('household', 'misc', 'Misc', 4),
    ('household', 'other', 'Other', 5),
    ('personal-care', 'haircut', 'Haircut', 1),
    ('personal-care', 'toiletries', 'Toiletries', 2),
    ('personal-care', 'grooming', 'Grooming', 3),
    ('personal-care', 'other', 'Other', 4),
    ('dining-out', 'restaurants', 'Restaurants', 1),
    ('dining-out', 'cafes', 'Cafes', 2),
    ('dining-out', 'delivery', 'Delivery', 3),
    ('dining-out', 'takeout', 'Takeout', 4),
    ('dining-out', 'other', 'Other', 5),
    ('entertainment', 'movies', 'Movies', 1),
    ('entertainment', 'events', 'Events', 2),
    ('entertainment', 'streaming', 'Streaming', 3),
    ('entertainment', 'concerts', 'Concerts', 4),
    ('entertainment', 'other', 'Other', 5),
    ('shopping', 'clothes', 'Clothes', 1),
    ('shopping', 'home', 'Home', 2),
    ('shopping', 'gifts', 'Gifts', 3),
    ('shopping', 'online', 'Online', 4),
    ('shopping', 'other', 'Other', 5),
    ('electronics', 'devices', 'Devices', 1),
    ('electronics', 'accessories', 'Accessories', 2),
    ('electronics', 'software', 'Software', 3),
    ('electronics', 'repairs', 'Repairs', 4),
    ('electronics', 'other', 'Other', 5),
    ('fashion', 'clothing', 'Clothing', 1),
    ('fashion', 'footwear', 'Footwear', 2),
    ('fashion', 'accessories', 'Accessories', 3),
    ('fashion', 'tailoring', 'Tailoring', 4),
    ('fashion', 'other', 'Other', 5),
    ('sports', 'equipment', 'Equipment', 1),
    ('sports', 'membership', 'Membership', 2),
    ('sports', 'classes', 'Classes', 3),
    ('sports', 'other', 'Other', 4),
    ('travel', 'flights', 'Flights', 1),
    ('travel', 'stay', 'Stay', 2),
    ('travel', 'local', 'Local Transport', 3),
    ('travel', 'food', 'Food', 4),
    ('travel', 'other', 'Other', 5),
    ('gaming', 'games', 'Games', 1),
    ('gaming', 'subscriptions', 'Subscriptions', 2),
    ('gaming', 'hardware', 'Hardware', 3),
    ('gaming', 'other', 'Other', 4),
    ('decor', 'furniture', 'Furniture', 1),
    ('decor', 'decor-items', 'Decor Items', 2),
    ('decor', 'lighting', 'Lighting', 3),
    ('decor', 'other', 'Other', 4),
    ('beauty', 'salon', 'Salon', 1),
    ('beauty', 'skincare', 'Skin Care', 2),
    ('beauty', 'cosmetics', 'Cosmetics', 3),
    ('beauty', 'other', 'Other', 4),
    ('pets', 'food', 'Food', 1),
    ('pets', 'medical', 'Medical', 2),
    ('pets', 'grooming', 'Grooming', 3),
    ('pets', 'other', 'Other', 4),
    ('hobbies', 'crafts', 'Crafts', 1),
    ('hobbies', 'learning', 'Learning', 2),
    ('hobbies', 'tools', 'Tools', 3),
    ('hobbies', 'other', 'Other', 4),
    ('savings', 'goal-savings', 'Goal Savings', 1),
    ('savings', 'cash', 'Cash Reserve', 2),
    ('savings', 'other', 'Other', 3),
    ('emergency-fund', 'liquid-fund', 'Liquid Fund', 1),
    ('emergency-fund', 'fd', 'FD', 2),
    ('emergency-fund', 'other', 'Other', 3),
    ('loan-repayment', 'home-loan', 'Home Loan', 1),
    ('loan-repayment', 'education-loan', 'Education Loan', 2),
    ('loan-repayment', 'personal-loan', 'Personal Loan', 3),
    ('loan-repayment', 'other', 'Other', 4),
    ('credit-card-payment', 'full-payment', 'Full Payment', 1),
    ('credit-card-payment', 'minimum-due', 'Minimum Due', 2),
    ('credit-card-payment', 'other', 'Other', 3),
    ('transfer', 'bank-transfer', 'Bank Transfer', 1),
    ('transfer', 'upi', 'UPI', 2),
    ('transfer', 'cash', 'Cash', 3),
    ('transfer', 'other', 'Other', 4),
    ('stocks', 'direct-equity', 'Direct Equity', 1),
    ('stocks', 'sip', 'SIP', 2),
    ('stocks', 'other', 'Other', 3),
    ('mutual-funds', 'equity', 'Equity', 1),
    ('mutual-funds', 'debt', 'Debt', 2),
    ('mutual-funds', 'hybrid', 'Hybrid', 3),
    ('mutual-funds', 'other', 'Other', 4),
    ('etf', 'equity', 'Equity', 1),
    ('etf', 'debt', 'Debt', 2),
    ('etf', 'other', 'Other', 3),
    ('gold', 'sov', 'Sovereign Gold Bond', 1),
    ('gold', 'physical', 'Physical Gold', 2),
    ('gold', 'digital', 'Digital Gold', 3),
    ('gold', 'other', 'Other', 4),
    ('crypto', 'spot', 'Spot Buy', 1),
    ('crypto', 'staking', 'Staking', 2),
    ('crypto', 'other', 'Other', 3),
    ('fd', 'bank-fd', 'Bank FD', 1),
    ('fd', 'corporate-fd', 'Corporate FD', 2),
    ('fd', 'other', 'Other', 3),
    ('bonds', 'government', 'Government', 1),
    ('bonds', 'corporate', 'Corporate', 2),
    ('bonds', 'other', 'Other', 3),
    ('ppf', 'ppf-account', 'PPF Account', 1),
    ('ppf', 'other', 'Other', 2),
    ('nps', 'tier-1', 'Tier I', 1),
    ('nps', 'tier-2', 'Tier II', 2),
    ('nps', 'other', 'Other', 3),
    ('taxes', 'income-tax', 'Income Tax', 1),
    ('taxes', 'property-tax', 'Property Tax', 2),
    ('taxes', 'gst', 'GST', 3),
    ('taxes', 'tds', 'TDS', 4),
    ('taxes', 'other', 'Other', 5),
    ('gifts', 'birthday', 'Birthday', 1),
    ('gifts', 'wedding', 'Wedding', 2),
    ('gifts', 'festival', 'Festival', 3),
    ('gifts', 'charity', 'Charity', 4),
    ('gifts', 'other', 'Other', 5),
    ('business', 'operations', 'Operations', 1),
    ('business', 'travel', 'Travel', 2),
    ('business', 'tools', 'Tools', 3),
    ('business', 'marketing', 'Marketing', 4),
    ('business', 'subscriptions', 'Subscriptions', 5),
    ('business', 'other', 'Other', 6)
)
insert into public.subcategories (category_id, slug, name, is_system, sort_order)
select c.id, seed.slug, seed.name, true, seed.sort_order
from seed
join public.categories c on c.slug = seed.category_slug and c.is_system = true
on conflict do nothing;

insert into public.subcategories (category_id, slug, name, is_system, sort_order)
select c.id, 'other', 'Other', true, 999
from public.categories c
left join public.subcategories s on s.category_id = c.id and s.slug = 'other'
where c.is_system = true and s.id is null
on conflict do nothing;

create or replace view public.expense_rollup as
select
  e.user_id,
  date_trunc('month', e.date)::date as month,
  sum(e.amount) as gross_spend,
  sum(coalesce(e.monthly_allocated_amount, 0)) as allocated_spend,
  sum(case when e.purpose = 'needs' then e.amount else 0 end) as needs_spend,
  sum(case when e.purpose = 'wants' then e.amount else 0 end) as wants_spend,
  sum(case when e.purpose = 'investment' then e.amount else 0 end) as investment_spend,
  sum(case when e.purpose = 'financial' then e.amount else 0 end) as financial_spend
from public.expenses e
group by e.user_id, date_trunc('month', e.date)::date;
