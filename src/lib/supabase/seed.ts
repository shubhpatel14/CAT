import type { SupabaseClient, User } from "@supabase/supabase-js";
import { buildInitialDataset } from "@/lib/seed-builder";

function throwIfError(
  error: { message: string; code?: string; hint?: string } | null,
  context: string
) {
  if (!error) return;
  const parts = [`${context}: ${error.message}`];
  if (error.code) parts.push(`code=${error.code}`);
  if (error.hint) parts.push(`hint=${error.hint}`);
  throw new Error(parts.join(" | "));
}

export async function ensureUserSeededInSupabase(
  supabase: SupabaseClient,
  user: User
) {
  const { data: existingSettings, error: checkError } = await supabase
    .from("profiles_settings")
    .select("id, workbook_imported")
    .eq("user_id", user.id)
    .maybeSingle();

  throwIfError(checkError, "Checking profiles_settings");

  if (existingSettings?.workbook_imported) {
    return;
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "CAT 2027 Aspirant";
  const initial = buildInitialDataset(user.id, displayName);

  // Idempotent upserts prevent duplicate imports even on concurrent requests
  const { error: settingsErr } = await supabase
    .from("profiles_settings")
    .upsert(
      {
        user_id: user.id,
        display_name: initial.settings.display_name,
        prep_start_date: initial.settings.prep_start_date,
        exam_date: initial.settings.exam_date,
        target_percentile: initial.settings.target_percentile,
        selected_routine_key: initial.settings.selected_routine_key,
        workbook_imported: true,
      },
      { onConflict: "user_id" }
    );
  throwIfError(settingsErr, "Seeding profiles_settings");

  const { error: phasesErr } = await supabase.from("prep_phases").upsert(
    initial.phases.map(({ id: _id, ...p }) => p),
    { onConflict: "user_id,phase_number", ignoreDuplicates: true }
  );
  throwIfError(phasesErr, "Seeding prep_phases");

  const { error: weeksErr } = await supabase.from("weekly_plans").upsert(
    initial.weeklyPlans.map(({ id: _id, updated_at: _u, ...w }) => w),
    { onConflict: "user_id,week_number", ignoreDuplicates: true }
  );
  throwIfError(weeksErr, "Seeding weekly_plans");

  const { error: topicsErr } = await supabase.from("topics").upsert(
    initial.topics.map(({ id: _id, updated_at: _u, ...t }) => t),
    { onConflict: "user_id,section,topic", ignoreDuplicates: true }
  );
  throwIfError(topicsErr, "Seeding topics");

  const { error: resErr } = await supabase.from("free_resources").upsert(
    initial.resources.map(({ id: _id, ...r }) => r),
    { onConflict: "user_id,section,resource_name", ignoreDuplicates: true }
  );
  throwIfError(resErr, "Seeding free_resources");

  const { count: mockCount, error: mockCountErr } = await supabase
    .from("mock_tests")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  throwIfError(mockCountErr, "Counting mock_tests");

  if (!mockCount) {
    const { error: mockErr } = await supabase.from("mock_tests").insert(
      initial.mocks.map(
        ({
          id: _id,
          total_attempts: _ta,
          total_score: _ts,
          created_at: _ca,
          updated_at: _ua,
          ...m
        }) => m
      )
    );
    throwIfError(mockErr, "Seeding mock_tests");
  }

  const { count: mistakeCount, error: mistakeCountErr } = await supabase
    .from("mistakes")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  throwIfError(mistakeCountErr, "Counting mistakes");

  if (!mistakeCount) {
    const { error: mistakeErr } = await supabase.from("mistakes").insert(
      initial.mistakes.map(
        ({ id: _id, created_at: _ca, updated_at: _ua, ...m }) => m
      )
    );
    throwIfError(mistakeErr, "Seeding mistakes");
  }

  const { data: tplRows, error: tplErr } = await supabase
    .from("routine_templates")
    .upsert(
      initial.routineTemplates.map(({ id: _id, ...tpl }) => tpl),
      { onConflict: "user_id,template_key" }
    )
    .select("*");
  throwIfError(tplErr, "Seeding routine_templates");

  const { count: blockCount, error: blockCountErr } = await supabase
    .from("routine_blocks")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  throwIfError(blockCountErr, "Counting routine_blocks");

  if (!blockCount && tplRows) {
    const keyToId = new Map<string, string>();
    for (const row of tplRows) {
      keyToId.set(row.template_key, row.id);
    }
    const blocksToInsert: Array<Record<string, unknown>> = [];
    for (const tpl of initial.routineTemplates) {
      const realTplId = keyToId.get(tpl.template_key);
      if (!realTplId) continue;
      for (const b of initial.routineBlocks.filter(
        (rb) => rb.template_id === tpl.id
      )) {
        blocksToInsert.push({
          user_id: user.id,
          template_id: realTplId,
          time_slot: b.time_slot,
          task_title: b.task_title,
          section: b.section,
          planned_minutes: b.planned_minutes,
          sort_order: b.sort_order,
        });
      }
    }
    if (blocksToInsert.length > 0) {
      const { error: blocksErr } = await supabase
        .from("routine_blocks")
        .insert(blocksToInsert);
      throwIfError(blocksErr, "Seeding routine_blocks");
    }
  }

  const { count: calCount, error: calCountErr } = await supabase
    .from("calendar_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  throwIfError(calCountErr, "Counting calendar_events");

  if (!calCount) {
    const { error: calErr } = await supabase
      .from("calendar_events")
      .insert(initial.calendarEvents.map(({ id: _id, ...c }) => c));
    throwIfError(calErr, "Seeding calendar_events");
  }

  const { count: histCount, error: histCountErr } = await supabase
    .from("import_history")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);
  throwIfError(histCountErr, "Counting import_history");

  if (!histCount) {
    const { error: histErr } = await supabase
      .from("import_history")
      .insert(initial.importHistory.map(({ id: _id, ...h }) => h));
    throwIfError(histErr, "Seeding import_history");
  }
}
