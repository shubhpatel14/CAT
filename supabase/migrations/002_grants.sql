-- Ensure authenticated Supabase users have table privileges (RLS policies still enforce auth.uid() = user_id)
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.profiles_settings,
  public.prep_phases,
  public.weekly_plans,
  public.topics,
  public.mock_tests,
  public.mistakes,
  public.free_resources,
  public.routine_templates,
  public.routine_blocks,
  public.daily_study_logs,
  public.daily_checklist_items,
  public.calendar_events,
  public.notes,
  public.import_history
to authenticated;
