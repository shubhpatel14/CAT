import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ensureUserSeededInSupabase } from "@/lib/supabase/seed";
import type { ParsedWorkbookImport } from "@/lib/excel-io";
import { addDaysISO } from "@/lib/utils";
import type {
  CalendarEvent,
  CommandCenterDataset,
  DailyChecklistItem,
  DailyStudyLog,
  FreeResource,
  MistakeItem,
  MockTest,
  NoteItem,
  ProfileSettings,
  RoutineBlock,
  TopicItem,
  WeeklyPlan,
} from "@/types/cat";

async function localCall<T>(
  action: string,
  payload?: Record<string, unknown>
): Promise<T> {
  const res = await fetch("/api/local-db", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Database operation failed");
  }
  return json as T;
}

export async function fetchCommandCenterDataset(): Promise<{
  dataset: CommandCenterDataset;
  mode: "supabase" | "local";
  userEmail: string | null;
}> {
  if (!isSupabaseConfigured()) {
    const res = await fetch("/api/local-db", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load local workspace database");
    const dataset = (await res.json()) as CommandCenterDataset;
    return { dataset, mode: "local", userEmail: "local@cat2027.workspace" };
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error("Not authenticated");
  }

  await ensureUserSeededInSupabase(supabase, user);

  const [
    settingsRes,
    phasesRes,
    weeksRes,
    topicsRes,
    mocksRes,
    mistakesRes,
    resourcesRes,
    tplRes,
    blocksRes,
    logsRes,
    checklistRes,
    calRes,
    notesRes,
    histRes,
  ] = await Promise.all([
    supabase
      .from("profiles_settings")
      .select("*")
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("prep_phases")
      .select("*")
      .eq("user_id", user.id)
      .order("phase_number"),
    supabase
      .from("weekly_plans")
      .select("*")
      .eq("user_id", user.id)
      .order("week_number"),
    supabase
      .from("topics")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order"),
    supabase
      .from("mock_tests")
      .select("*")
      .eq("user_id", user.id)
      .order("mock_number"),
    supabase
      .from("mistakes")
      .select("*")
      .eq("user_id", user.id)
      .order("mistake_date", { ascending: false }),
    supabase
      .from("free_resources")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order"),
    supabase
      .from("routine_templates")
      .select("*")
      .eq("user_id", user.id)
      .order("template_key"),
    supabase
      .from("routine_blocks")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order"),
    supabase
      .from("daily_study_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("log_date", { ascending: false }),
    supabase
      .from("daily_checklist_items")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order"),
    supabase
      .from("calendar_events")
      .select("*")
      .eq("user_id", user.id)
      .order("event_date"),
    supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase
      .from("import_history")
      .select("*")
      .eq("user_id", user.id)
      .order("imported_at", { ascending: false }),
  ]);

    if (settingsRes.error) {
      throw new Error(
        `profiles_settings query failed: ${settingsRes.error.message}${
          settingsRes.error.code ? ` (code=${settingsRes.error.code})` : ""
        }`
      );
    }

  const dataset: CommandCenterDataset = {
    settings: settingsRes.data as ProfileSettings,
    phases: phasesRes.data ?? [],
    weeklyPlans: weeksRes.data ?? [],
    topics: topicsRes.data ?? [],
    mocks: mocksRes.data ?? [],
    mistakes: mistakesRes.data ?? [],
    resources: resourcesRes.data ?? [],
    routineTemplates: tplRes.data ?? [],
    routineBlocks: blocksRes.data ?? [],
    dailyLogs: logsRes.data ?? [],
    dailyChecklist: checklistRes.data ?? [],
    calendarEvents: calRes.data ?? [],
    notes: notesRes.data ?? [],
    importHistory: histRes.data ?? [],
  };

  return { dataset, mode: "supabase", userEmail: user.email ?? null };
}

export async function dbUpdateSettings(
  userId: string,
  patch: Partial<ProfileSettings>
): Promise<ProfileSettings> {
  if (!isSupabaseConfigured()) {
    return localCall<ProfileSettings>("updateSettings", patch as Record<string, unknown>);
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles_settings")
    .update(patch)
    .eq("user_id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return data as ProfileSettings;
}

export async function dbUpdateWeeklyPlan(
  id: string,
  patch: Partial<WeeklyPlan>
): Promise<WeeklyPlan> {
  if (!isSupabaseConfigured()) {
    return localCall<WeeklyPlan>("updateWeeklyPlan", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("weekly_plans")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as WeeklyPlan;
}

export async function dbUpdateTopic(
  id: string,
  patch: Partial<TopicItem>
): Promise<TopicItem> {
  if (!isSupabaseConfigured()) {
    return localCall<TopicItem>("updateTopic", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("topics")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as TopicItem;
}

export async function dbCreateTopic(
  userId: string,
  input: Omit<TopicItem, "id" | "user_id" | "updated_at">
): Promise<TopicItem> {
  if (!isSupabaseConfigured()) {
    return localCall<TopicItem>("createTopic", input as Record<string, unknown>);
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("topics")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as TopicItem;
}

export async function dbDeleteTopic(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteTopic", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("topics").delete().eq("id", id);
  if (error) throw error;
}

export async function dbCreateMock(
  userId: string,
  input: Omit<
    MockTest,
    "id" | "user_id" | "total_attempts" | "total_score" | "created_at" | "updated_at"
  >
): Promise<MockTest> {
  if (!isSupabaseConfigured()) {
    return localCall<MockTest>("createMock", input as Record<string, unknown>);
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("mock_tests")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as MockTest;
}

export async function dbUpdateMock(
  id: string,
  patch: Partial<MockTest>
): Promise<MockTest> {
  if (!isSupabaseConfigured()) {
    return localCall<MockTest>("updateMock", { id, patch });
  }
  const supabase = createClient();
  const {
    total_attempts: _ta,
    total_score: _ts,
    id: _id,
    user_id: _uid,
    created_at: _ca,
    updated_at: _ua,
    ...cleanPatch
  } = patch;
  const { data, error } = await supabase
    .from("mock_tests")
    .update(cleanPatch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as MockTest;
}

export async function dbDeleteMock(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteMock", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("mock_tests").delete().eq("id", id);
  if (error) throw error;
}

export async function dbCreateMistake(
  userId: string,
  input: Omit<MistakeItem, "id" | "user_id" | "created_at" | "updated_at">
): Promise<MistakeItem> {
  const payload = {
    ...input,
    revisit_date: input.revisit_date || addDaysISO(input.mistake_date, 7),
  };
  if (!isSupabaseConfigured()) {
    return localCall<MistakeItem>(
      "createMistake",
      payload as Record<string, unknown>
    );
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("mistakes")
    .insert({ ...payload, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as MistakeItem;
}

export async function dbUpdateMistake(
  id: string,
  patch: Partial<MistakeItem>
): Promise<MistakeItem> {
  if (!isSupabaseConfigured()) {
    return localCall<MistakeItem>("updateMistake", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("mistakes")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as MistakeItem;
}

export async function dbDeleteMistake(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteMistake", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("mistakes").delete().eq("id", id);
  if (error) throw error;
}

export async function dbCreateResource(
  userId: string,
  input: Omit<FreeResource, "id" | "user_id" | "sort_order">
): Promise<FreeResource> {
  if (!isSupabaseConfigured()) {
    return localCall<FreeResource>(
      "createResource",
      input as Record<string, unknown>
    );
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("free_resources")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as FreeResource;
}

export async function dbUpdateResource(
  id: string,
  patch: Partial<FreeResource>
): Promise<FreeResource> {
  if (!isSupabaseConfigured()) {
    return localCall<FreeResource>("updateResource", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("free_resources")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as FreeResource;
}

export async function dbDeleteResource(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteResource", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("free_resources").delete().eq("id", id);
  if (error) throw error;
}

export async function dbUpsertDailyLog(
  userId: string,
  input: Omit<DailyStudyLog, "id" | "user_id" | "total_hours">
): Promise<DailyStudyLog> {
  if (!isSupabaseConfigured()) {
    return localCall<DailyStudyLog>(
      "upsertDailyLog",
      input as Record<string, unknown>
    );
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("daily_study_logs")
    .upsert({ ...input, user_id: userId }, { onConflict: "user_id,log_date" })
    .select("*")
    .single();
  if (error) throw error;
  return data as DailyStudyLog;
}

export async function dbUpsertChecklistItem(
  userId: string,
  input: Partial<DailyChecklistItem> & { log_date: string; task_title: string }
): Promise<DailyChecklistItem> {
  if (!isSupabaseConfigured()) {
    return localCall<DailyChecklistItem>(
      "upsertChecklistItem",
      input as Record<string, unknown>
    );
  }
  const supabase = createClient();
  if (input.id) {
    const { id, ...patch } = input;
    const { data, error } = await supabase
      .from("daily_checklist_items")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return data as DailyChecklistItem;
  }
  const { data, error } = await supabase
    .from("daily_checklist_items")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as DailyChecklistItem;
}

export async function dbDeleteChecklistItem(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteChecklistItem", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase
    .from("daily_checklist_items")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function dbCreateRoutineBlock(
  userId: string,
  input: Omit<RoutineBlock, "id" | "user_id">
): Promise<RoutineBlock> {
  if (!isSupabaseConfigured()) {
    return localCall<RoutineBlock>(
      "createRoutineBlock",
      input as Record<string, unknown>
    );
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("routine_blocks")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as RoutineBlock;
}

export async function dbUpdateRoutineBlock(
  id: string,
  patch: Partial<RoutineBlock>
): Promise<RoutineBlock> {
  if (!isSupabaseConfigured()) {
    return localCall<RoutineBlock>("updateRoutineBlock", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("routine_blocks")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as RoutineBlock;
}

export async function dbDeleteRoutineBlock(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteRoutineBlock", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("routine_blocks").delete().eq("id", id);
  if (error) throw error;
}

export async function dbCreateCalendarEvent(
  userId: string,
  input: Omit<CalendarEvent, "id" | "user_id">
): Promise<CalendarEvent> {
  if (!isSupabaseConfigured()) {
    return localCall<CalendarEvent>(
      "createCalendarEvent",
      input as Record<string, unknown>
    );
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as CalendarEvent;
}

export async function dbUpdateCalendarEvent(
  id: string,
  patch: Partial<CalendarEvent>
): Promise<CalendarEvent> {
  if (!isSupabaseConfigured()) {
    return localCall<CalendarEvent>("updateCalendarEvent", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as CalendarEvent;
}

export async function dbDeleteCalendarEvent(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteCalendarEvent", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

export async function dbCreateNote(
  userId: string,
  input: Omit<NoteItem, "id" | "user_id" | "created_at" | "updated_at">
): Promise<NoteItem> {
  if (!isSupabaseConfigured()) {
    return localCall<NoteItem>("createNote", input as Record<string, unknown>);
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("notes")
    .insert({ ...input, user_id: userId })
    .select("*")
    .single();
  if (error) throw error;
  return data as NoteItem;
}

export async function dbUpdateNote(
  id: string,
  patch: Partial<NoteItem>
): Promise<NoteItem> {
  if (!isSupabaseConfigured()) {
    return localCall<NoteItem>("updateNote", { id, patch });
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from("notes")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as NoteItem;
}

export async function dbDeleteNote(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    await localCall("deleteNote", { id });
    return;
  }
  const supabase = createClient();
  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) throw error;
}

export async function dbImportWorkbook(
  userId: string,
  parsed: ParsedWorkbookImport,
  sourceName: string
): Promise<{ importedCount: number }> {
  if (!isSupabaseConfigured()) {
    const res = await localCall<{ importedCount: number }>("importWorkbook", {
      parsed,
      sourceName,
    });
    return { importedCount: res.importedCount };
  }

  const supabase = createClient();
  let importedCount = 0;

  if (parsed.prepStartDate || parsed.examDate) {
    const patch: Record<string, string> = {};
    if (parsed.prepStartDate) patch.prep_start_date = parsed.prepStartDate;
    if (parsed.examDate) patch.exam_date = parsed.examDate;
    await supabase.from("profiles_settings").update(patch).eq("user_id", userId);
  }

  for (const w of parsed.weeklyPlans) {
    const { error } = await supabase
      .from("weekly_plans")
      .update({
        quant_syllabus: w.quant_syllabus,
        varc_assignment: w.varc_assignment,
        dilr_assignment: w.dilr_assignment,
        tests_this_week: w.tests_this_week,
        milestone_admin: w.milestone_admin,
        status: w.status,
        personal_notes: w.personal_notes,
      })
      .eq("user_id", userId)
      .eq("week_number", w.week_number);
    if (!error) importedCount += 1;
  }

  for (const t of parsed.topics) {
    await supabase.from("topics").upsert(
      {
        user_id: userId,
        section: t.section,
        area: t.area,
        topic: t.topic,
        subtopics: t.subtopics,
        planned_week: t.planned_week,
        concept_completed: t.concept_completed,
        practice_completed: t.practice_completed,
        pyqs_completed: t.pyqs_completed,
        confidence: t.confidence,
        revision_1_completed: t.revision_1_completed,
        revision_2_completed: t.revision_2_completed,
        personal_notes: t.personal_notes,
      },
      { onConflict: "user_id,section,topic" }
    );
    importedCount += 1;
  }

  const { data: existingMocks } = await supabase
    .from("mock_tests")
    .select("mock_number, mock_series")
    .eq("user_id", userId);
  const existingMockKeys = new Set(
    (existingMocks ?? []).map(
      (m) => `${m.mock_number}::${m.mock_series.toLowerCase()}`
    )
  );
  const newMocks = parsed.mocks.filter(
    (m) =>
      !existingMockKeys.has(
        `${m.mock_number}::${m.mock_series.toLowerCase()}`
      )
  );
  if (newMocks.length > 0) {
    await supabase
      .from("mock_tests")
      .insert(newMocks.map((m) => ({ ...m, user_id: userId })));
    importedCount += newMocks.length;
  }

  const { data: existingMistakes } = await supabase
    .from("mistakes")
    .select("mistake_date, source, question_ref, topic")
    .eq("user_id", userId);
  const existingMistakeKeys = new Set(
    (existingMistakes ?? []).map(
      (m) =>
        `${m.mistake_date}::${m.source.toLowerCase()}::${m.question_ref.toLowerCase()}::${m.topic.toLowerCase()}`
    )
  );
  const newMistakes = parsed.mistakes.filter(
    (m) =>
      !existingMistakeKeys.has(
        `${m.mistake_date}::${m.source.toLowerCase()}::${m.question_ref.toLowerCase()}::${m.topic.toLowerCase()}`
      )
  );
  if (newMistakes.length > 0) {
    await supabase
      .from("mistakes")
      .insert(newMistakes.map((m) => ({ ...m, user_id: userId })));
    importedCount += newMistakes.length;
  }

  for (const r of parsed.resources) {
    if (!r.url) continue;
    await supabase.from("free_resources").upsert(
      {
        user_id: userId,
        section: r.section,
        resource_name: r.resource_name,
        recommended_usage: r.recommended_usage,
        url: r.url,
        is_default: false,
      },
      { onConflict: "user_id,section,resource_name", ignoreDuplicates: true }
    );
    importedCount += 1;
  }

  await supabase.from("import_history").insert({
    user_id: userId,
    source_name: sourceName,
    sheets_imported: parsed.sheetsFound,
    records_count: importedCount,
  });

  return { importedCount };
}
