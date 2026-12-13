-- CAT 2027 Command Center - Complete PostgreSQL Schema with Row Level Security
-- Run this migration in your Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. User preparation settings (Start Here sheet)
create table if not exists public.profiles_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null default 'CAT 2027 Aspirant',
  prep_start_date date not null default '2026-12-13',
  exam_date date not null default '2027-11-28',
  target_percentile numeric(5,2) not null default 99.50,
  selected_routine_key text not null default 'working_weekday',
  workbook_imported boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_profiles_settings_updated_at
before update on public.profiles_settings
for each row execute function public.handle_updated_at();

-- 2. Preparation Phases (Start Here sheet - The 5 phases)
create table if not exists public.prep_phases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  phase_number int not null check (phase_number between 1 and 5),
  name text not null,
  start_week int not null,
  end_week int not null,
  start_offset_days int not null,
  end_offset_days int not null,
  description text not null,
  hours_per_week text not null,
  created_at timestamptz not null default now(),
  unique(user_id, phase_number)
);

-- 3. Weekly Study Plan (52 weeks + weekly review)
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_number int not null check (week_number between 1 and 52),
  phase_number int not null,
  phase_name text not null,
  quant_syllabus text not null default '',
  varc_assignment text not null default '',
  dilr_assignment text not null default '',
  tests_this_week text not null default '',
  milestone_admin text not null default '',
  target_hours_label text not null default '',
  target_hours_min numeric(5,2) not null default 10,
  target_hours_max numeric(5,2) not null default 12,
  actual_hours numeric(6,2) not null default 0,
  is_buffer boolean not null default false,
  status text not null default 'Not Started' check (status in ('Not Started', 'In Progress', 'Completed')),
  personal_notes text not null default '',
  review_completed text not null default '',
  review_incomplete text not null default '',
  review_learned text not null default '',
  review_challenges text not null default '',
  review_improvements text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, week_number)
);

create trigger set_weekly_plans_updated_at
before update on public.weekly_plans
for each row execute function public.handle_updated_at();

-- 4. Topic Tracker
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  section text not null check (section in ('Quant', 'VARC', 'DILR')),
  area text not null,
  topic text not null,
  subtopics text not null default '',
  planned_week text not null default '',
  planned_week_start int,
  planned_week_end int,
  sort_order int not null default 0,
  concept_completed boolean not null default false,
  practice_completed boolean not null default false,
  pyqs_completed boolean not null default false,
  confidence int check (confidence is null or (confidence >= 1 and confidence <= 5)),
  revision_1_completed boolean not null default false,
  revision_2_completed boolean not null default false,
  revision_1_due_date date,
  revision_2_due_date date,
  personal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, section, topic)
);

create trigger set_topics_updated_at
before update on public.topics
for each row execute function public.handle_updated_at();

-- 5. Mock Test Tracker + Detailed Mock Analysis
create table if not exists public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mock_number int not null,
  mock_date date not null default current_date,
  mock_series text not null,
  varc_attempts int not null default 0,
  varc_score numeric(6,2) not null default 0,
  dilr_attempts int not null default 0,
  dilr_score numeric(6,2) not null default 0,
  qa_attempts int not null default 0,
  qa_score numeric(6,2) not null default 0,
  total_attempts int generated always as (varc_attempts + dilr_attempts + qa_attempts) stored,
  total_score numeric(6,2) generated always as (varc_score + dilr_score + qa_score) stored,
  percentile numeric(5,2),
  analysis_completed boolean not null default false,
  biggest_lesson text not null default '',
  wrong_questions text not null default '',
  skipped_questions text not null default '',
  time_consuming_questions text not null default '',
  section_performance_notes text not null default '',
  time_management_issues text not null default '',
  set_selection_mistakes text not null default '',
  key_lessons text not null default '',
  action_points text not null default '',
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_mock_tests_updated_at
before update on public.mock_tests
for each row execute function public.handle_updated_at();

-- 6. Mistake Log
create table if not exists public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mistake_date date not null default current_date,
  source text not null,
  section text not null check (section in ('QA', 'VARC', 'DILR')),
  topic text not null,
  question_ref text not null default '',
  mistake_type text not null check (mistake_type in (
    'Concept gap',
    'Calculation error',
    'Misread question',
    'Time sink',
    'Wrong guess',
    'Option elimination',
    'Set selection'
  )),
  what_went_wrong text not null default '',
  rule_for_next_time text not null default '',
  revisit_date date not null default (current_date + interval '7 days')::date,
  resolved boolean not null default false,
  repeat_count int not null default 1,
  reattempt_count int not null default 0,
  is_example boolean not null default false,
  mock_test_id uuid references public.mock_tests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_mistakes_updated_at
before update on public.mistakes
for each row execute function public.handle_updated_at();

-- 7. Free Resources Library
create table if not exists public.free_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  section text not null,
  resource_name text not null,
  recommended_usage text not null default '',
  url text not null,
  status text not null default 'Not Started' check (status in ('Not Started', 'In Progress', 'Completed')),
  personal_notes text not null default '',
  is_default boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, section, resource_name)
);

create trigger set_free_resources_updated_at
before update on public.free_resources
for each row execute function public.handle_updated_at();

-- 8. Daily Routine Templates & Blocks
create table if not exists public.routine_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_key text not null,
  name text not null,
  target_summary text not null default '',
  created_at timestamptz not null default now(),
  unique(user_id, template_key)
);

create table if not exists public.routine_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id uuid not null references public.routine_templates(id) on delete cascade,
  time_slot text not null,
  task_title text not null,
  section text not null default 'General',
  planned_minutes int not null default 45,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 9. Daily Study Logs & Daily Checklist
create table if not exists public.daily_study_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  quant_hours numeric(5,2) not null default 0,
  varc_hours numeric(5,2) not null default 0,
  dilr_hours numeric(5,2) not null default 0,
  reading_hours numeric(5,2) not null default 0,
  revision_hours numeric(5,2) not null default 0,
  mock_hours numeric(5,2) not null default 0,
  total_hours numeric(6,2) generated always as (
    quant_hours + varc_hours + dilr_hours + reading_hours + revision_hours + mock_hours
  ) stored,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, log_date)
);

create trigger set_daily_study_logs_updated_at
before update on public.daily_study_logs
for each row execute function public.handle_updated_at();

create table if not exists public.daily_checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  task_title text not null,
  section text not null default 'General',
  planned_minutes int not null default 45,
  actual_minutes int not null default 0,
  completed boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_daily_checklist_items_updated_at
before update on public.daily_checklist_items
for each row execute function public.handle_updated_at();

-- 10. Calendar Events
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_date date not null,
  title text not null,
  event_type text not null check (event_type in ('study_task', 'mock_test', 'topic_test', 'revision', 'milestone')),
  section text not null default 'General',
  notes text not null default '',
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_calendar_events_updated_at
before update on public.calendar_events
for each row execute function public.handle_updated_at();

-- 11. Personal Notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null check (category in (
    'Quant Formulas',
    'Shortcut Methods',
    'VARC Learnings',
    'DILR Approaches',
    'Mock Analysis',
    'General'
  )),
  content text not null default '',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_notes_updated_at
before update on public.notes
for each row execute function public.handle_updated_at();

-- 12. Import History (avoid duplicate workbook imports & track Excel/CSV imports)
create table if not exists public.import_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_name text not null,
  sheets_imported text[] not null default '{}',
  records_count int not null default 0,
  imported_at timestamptz not null default now()
);

-- Indexes for fast queries
create index if not exists idx_weekly_plans_user_week on public.weekly_plans(user_id, week_number);
create index if not exists idx_topics_user_section on public.topics(user_id, section, sort_order);
create index if not exists idx_mock_tests_user_date on public.mock_tests(user_id, mock_date desc);
create index if not exists idx_mistakes_user_revisit on public.mistakes(user_id, resolved, revisit_date);
create index if not exists idx_daily_logs_user_date on public.daily_study_logs(user_id, log_date desc);
create index if not exists idx_calendar_events_user_date on public.calendar_events(user_id, event_date);
create index if not exists idx_notes_user_category on public.notes(user_id, category);

-- Enable Row Level Security on every table
alter table public.profiles_settings enable row level security;
alter table public.prep_phases enable row level security;
alter table public.weekly_plans enable row level security;
alter table public.topics enable row level security;
alter table public.mock_tests enable row level security;
alter table public.mistakes enable row level security;
alter table public.free_resources enable row level security;
alter table public.routine_templates enable row level security;
alter table public.routine_blocks enable row level security;
alter table public.daily_study_logs enable row level security;
alter table public.daily_checklist_items enable row level security;
alter table public.calendar_events enable row level security;
alter table public.notes enable row level security;
alter table public.import_history enable row level security;

-- RLS Policies: Each user can only read/write their own rows
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles_settings',
    'prep_phases',
    'weekly_plans',
    'topics',
    'mock_tests',
    'mistakes',
    'free_resources',
    'routine_templates',
    'routine_blocks',
    'daily_study_logs',
    'daily_checklist_items',
    'calendar_events',
    'notes',
    'import_history'
  ]
  loop
    execute format('drop policy if exists "%s_select_own" on public.%I;', tbl, tbl);
    execute format('create policy "%s_select_own" on public.%I for select using (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists "%s_insert_own" on public.%I;', tbl, tbl);
    execute format('create policy "%s_insert_own" on public.%I for insert with check (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists "%s_update_own" on public.%I;', tbl, tbl);
    execute format('create policy "%s_update_own" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists "%s_delete_own" on public.%I;', tbl, tbl);
    execute format('create policy "%s_delete_own" on public.%I for delete using (auth.uid() = user_id);', tbl, tbl);
  end loop;
end;
$$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

