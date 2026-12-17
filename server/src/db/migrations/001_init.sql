create table users (
  id serial primary key,
  phone text not null unique,
  name text not null default '',
  role text not null,
  created_at timestamptz not null default now()
);
create table otps (
  phone text primary key,
  code text not null,
  expires_at timestamptz not null
);
create table consents (
  id serial primary key,
  user_id integer not null references users(id),
  purpose text not null,
  created_at timestamptz not null default now()
);
create table plots (
  id serial primary key,
  user_id integer not null references users(id),
  name text not null,
  crop text not null,
  polygon jsonb not null,
  crs text not null default 'local',
  area_ha numeric not null,
  created_at timestamptz not null default now()
);
create table applications (
  id serial primary key,
  user_id integer not null references users(id),
  plot_id integer not null references plots(id),
  inflow numeric not null,
  emi numeric not null,
  analysis jsonb not null,
  status text not null,
  decision_note text not null default '',
  decided_by integer references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table verification_tasks (
  id serial primary key,
  application_id integer not null references applications(id),
  assigned_to integer references users(id),
  status text not null default 'open',
  result_note text not null default '',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table audit_log (
  id serial primary key,
  actor_id integer,
  action text not null,
  entity text not null,
  entity_id integer,
  details jsonb not null,
  created_at timestamptz not null default now()
)
