create table child (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  note text not null default '',
  -- The tutor who works with this child. Members see only their own children.
  tutor_id text references user(id) on delete set null,
  finished integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index child_workspace on child (workspace_id, name);

-- One kind of check for one child, with its goal.
create table goal (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  child_id text not null references child(id) on delete cascade,
  kind text not null,
  label text not null,
  unit text not null,
  top real,
  spread real not null,
  goal real not null,
  goal_day text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index goal_child on goal (child_id);

create table score (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  goal_id text not null references goal(id) on delete cascade,
  day text not null,
  score real not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (goal_id, day)
);

-- What the tutor decided: the teaching changed on this day, or they looked and kept it.
create table step (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  goal_id text not null references goal(id) on delete cascade,
  kind text not null check (kind in ('change', 'keep')),
  day text not null,
  text text not null,
  by_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index step_goal on step (goal_id, day);

create table letter (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  child_id text not null references child(id) on delete cascade,
  kind text not null check (kind in ('parents', 'meeting')),
  day text not null,
  body text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index letter_child on letter (child_id, created_at);
