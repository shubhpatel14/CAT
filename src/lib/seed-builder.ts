import {
  DEFAULT_EXAM_DATE,
  DEFAULT_START_DATE,
  SEED_EXAMPLE_MISTAKE,
  SEED_EXAMPLE_MOCK,
  SEED_FREE_RESOURCES,
  SEED_PHASES,
  SEED_ROUTINE_TEMPLATES,
  SEED_TOPICS,
  SEED_WEEKLY_PLAN,
} from "@/lib/workbook-data";
import { addDaysISO } from "@/lib/utils";
import type {
  CalendarEvent,
  CommandCenterDataset,
  FreeResource,
  MistakeItem,
  MockTest,
  PrepPhase,
  ProfileSettings,
  RoutineBlock,
  RoutineTemplate,
  TopicItem,
  WeeklyPlan,
} from "@/types/cat";

export function buildInitialDataset(
  userId: string,
  displayName = "CAT 2027 Aspirant"
): CommandCenterDataset {
  const now = new Date().toISOString();

  const settings: ProfileSettings = {
    id: crypto.randomUUID(),
    user_id: userId,
    display_name: displayName,
    prep_start_date: DEFAULT_START_DATE,
    exam_date: DEFAULT_EXAM_DATE,
    target_percentile: 99.5,
    selected_routine_key: "working_weekday",
    workbook_imported: true,
    created_at: now,
    updated_at: now,
  };

  const phases: PrepPhase[] = SEED_PHASES.map((p) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    phase_number: p.phase_number,
    name: p.name,
    start_week: p.start_week,
    end_week: p.end_week,
    start_offset_days: p.start_offset_days,
    end_offset_days: p.end_offset_days,
    description: p.description,
    hours_per_week: p.hours_per_week,
  }));

  const weeklyPlans: WeeklyPlan[] = SEED_WEEKLY_PLAN.map((w) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    week_number: w.week_number,
    phase_number: w.phase_number,
    phase_name: w.phase_name,
    quant_syllabus: w.quant_syllabus,
    varc_assignment: w.varc_assignment,
    dilr_assignment: w.dilr_assignment,
    tests_this_week: w.tests_this_week,
    milestone_admin: w.milestone_admin,
    target_hours_label: w.target_hours_label,
    target_hours_min: w.target_hours_min,
    target_hours_max: w.target_hours_max,
    actual_hours: 0,
    is_buffer: w.is_buffer,
    status: "Not Started",
    personal_notes: "",
    review_completed: "",
    review_incomplete: "",
    review_learned: "",
    review_challenges: "",
    review_improvements: "",
    updated_at: now,
  }));

  const topics: TopicItem[] = SEED_TOPICS.map((t) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    section: t.section,
    area: t.area,
    topic: t.topic,
    subtopics: t.subtopics,
    planned_week: t.planned_week,
    planned_week_start: t.planned_week_start,
    planned_week_end: t.planned_week_end,
    sort_order: t.sort_order,
    concept_completed: false,
    practice_completed: false,
    pyqs_completed: false,
    confidence: null,
    revision_1_completed: false,
    revision_2_completed: false,
    revision_1_due_date: null,
    revision_2_due_date: null,
    personal_notes: "",
    updated_at: now,
  }));

  const mocks: MockTest[] = [
    {
      id: crypto.randomUUID(),
      user_id: userId,
      ...SEED_EXAMPLE_MOCK,
      created_at: now,
      updated_at: now,
    },
  ];

  const mistakes: MistakeItem[] = [
    {
      id: crypto.randomUUID(),
      user_id: userId,
      ...SEED_EXAMPLE_MISTAKE,
      created_at: now,
      updated_at: now,
    },
  ];

  const resources: FreeResource[] = SEED_FREE_RESOURCES.map((r) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    section: r.section,
    resource_name: r.resource_name,
    recommended_usage: r.recommended_usage,
    url: r.url,
    status: "Not Started",
    personal_notes: "",
    is_default: true,
    sort_order: r.sort_order,
  }));

  const routineTemplates: RoutineTemplate[] = [];
  const routineBlocks: RoutineBlock[] = [];
  for (const tpl of SEED_ROUTINE_TEMPLATES) {
    const tplId = crypto.randomUUID();
    routineTemplates.push({
      id: tplId,
      user_id: userId,
      template_key: tpl.template_key,
      name: tpl.name,
      target_summary: tpl.target_summary,
    });
    for (const b of tpl.blocks) {
      routineBlocks.push({
        id: crypto.randomUUID(),
        user_id: userId,
        template_id: tplId,
        time_slot: b.time_slot,
        task_title: b.task_title,
        section: b.section,
        planned_minutes: b.planned_minutes,
        sort_order: b.sort_order,
      });
    }
  }

  // Generate calendar events from key tests & milestones in Weekly Plan so Calendar starts rich & linked to the workbook
  const calendarEvents: CalendarEvent[] = [];
  for (const w of SEED_WEEKLY_PLAN) {
    const weekStart = addDaysISO(DEFAULT_START_DATE, (w.week_number - 1) * 7);
    if (w.tests_this_week.trim()) {
      const lower = w.tests_this_week.toLowerCase();
      const eventType = lower.includes("mock") ? "mock_test" : "topic_test";
      calendarEvents.push({
        id: crypto.randomUUID(),
        user_id: userId,
        event_date: addDaysISO(weekStart, 5), // Saturday of that week
        title: `W${w.week_number}: ${w.tests_this_week}`,
        event_type: eventType,
        section: "General",
        notes: "Scheduled from CAT 2027 52-Week Study Planner",
        completed: false,
      });
    }
    if (w.milestone_admin.trim()) {
      calendarEvents.push({
        id: crypto.randomUUID(),
        user_id: userId,
        event_date: addDaysISO(weekStart, 6), // Sunday milestone review
        title: `W${w.week_number} Milestone: ${w.milestone_admin}`,
        event_type: "milestone",
        section: "General",
        notes: "Workbook milestone / admin reminder",
        completed: false,
      });
    }
  }

  return {
    settings,
    phases,
    weeklyPlans,
    topics,
    mocks,
    mistakes,
    resources,
    routineTemplates,
    routineBlocks,
    dailyLogs: [],
    dailyChecklist: [],
    calendarEvents,
    notes: [],
    importHistory: [
      {
        id: crypto.randomUUID(),
        user_id: userId,
        source_name: "CAT_2027_Study_Planner by Riyalizations.xlsx",
        sheets_imported: [
          "Start Here",
          "Weekly Plan",
          "Free Resources",
          "Topic Tracker",
          "Mock Tracker",
          "Mistake Log",
          "Daily Routines",
        ],
        records_count:
          phases.length +
          weeklyPlans.length +
          topics.length +
          mocks.length +
          mistakes.length +
          resources.length +
          routineBlocks.length,
        imported_at: now,
      },
    ],
  };
}
