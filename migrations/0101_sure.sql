-- 1 when somebody has said that an unlikely score is right. Until then it doesn't count.
alter table score add column sure integer not null default 0;
