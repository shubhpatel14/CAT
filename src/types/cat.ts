export type SectionType = "Quant" | "VARC" | "DILR";
export type MistakeSectionType = "QA" | "VARC" | "DILR";
export type WeekStatus = "Not Started" | "In Progress" | "Completed";
export type ResourceStatus = "Not Started" | "In Progress" | "Completed";

export type MistakeCategory =
  | "Concept gap"
  | "Calculation error"
  | "Misread question"
  | "Time sink"
  | "Wrong guess"
  | "Option elimination"
  | "Set selection";

export type NoteCategory =
  | "Quant Formulas"
  | "Shortcut Methods"
  | "VARC Learnings"
  | "DILR Approaches"
  | "Mock Analysis"
  | "General";

export type CalendarEventType =
  | "study_task"
  | "mock_test"
  | "topic_test"
  | "revision"
  | "milestone";

export interface ProfileSettings {
  id: string;
  user_id: string;
  display_name: string;
  prep_start_date: string; // YYYY-MM-DD
  exam_date: string; // YYYY-MM-DD
  target_percentile: number;
  selected_routine_key: string;
  workbook_imported: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PrepPhase {
  id: string;
  user_id: string;
  phase_number: number;
  name: string;
  start_week: number;
  end_week: number;
  start_offset_days: number;
  end_offset_days: number;
  description: string;
  hours_per_week: string;
}

export interface WeeklyPlan {
  id: string;
  user_id: string;
  week_number: number;
  phase_number: number;
  phase_name: string;
  quant_syllabus: string;
  varc_assignment: string;
  dilr_assignment: string;
  tests_this_week: string;
  milestone_admin: string;
  target_hours_label: string;
  target_hours_min: number;
  target_hours_max: number;
  actual_hours: number;
  is_buffer: boolean;
  status: WeekStatus;
  personal_notes: string;
  review_completed: string;
  review_incomplete: string;
  review_learned: string;
  review_challenges: string;
  review_improvements: string;
  updated_at?: string;
}

export interface TopicItem {
  id: string;
  user_id: string;
  section: SectionType;
  area: string;
  topic: string;
  subtopics: string;
  planned_week: string;
  planned_week_start: number | null;
  planned_week_end: number | null;
  sort_order: number;
  concept_completed: boolean;
  practice_completed: boolean;
  pyqs_completed: boolean;
  confidence: number | null;
  revision_1_completed: boolean;
  revision_2_completed: boolean;
  revision_1_due_date: string | null;
  revision_2_due_date: string | null;
  personal_notes: string;
  updated_at?: string;
}

export interface MockTest {
  id: string;
  user_id: string;
  mock_number: number;
  mock_date: string;
  mock_series: string;
  varc_attempts: number;
  varc_score: number;
  dilr_attempts: number;
  dilr_score: number;
  qa_attempts: number;
  qa_score: number;
  total_attempts: number;
  total_score: number;
  percentile: number | null;
  analysis_completed: boolean;
  biggest_lesson: string;
  wrong_questions: string;
  skipped_questions: string;
  time_consuming_questions: string;
  section_performance_notes: string;
  time_management_issues: string;
  set_selection_mistakes: string;
  key_lessons: string;
  action_points: string;
  is_example: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MistakeItem {
  id: string;
  user_id: string;
  mistake_date: string;
  source: string;
  section: MistakeSectionType;
  topic: string;
  question_ref: string;
  mistake_type: MistakeCategory;
  what_went_wrong: string;
  rule_for_next_time: string;
  revisit_date: string;
  resolved: boolean;
  repeat_count: number;
  reattempt_count: number;
  is_example: boolean;
  mock_test_id: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface FreeResource {
  id: string;
  user_id: string;
  section: string;
  resource_name: string;
  recommended_usage: string;
  url: string;
  status: ResourceStatus;
  personal_notes: string;
  is_default: boolean;
  sort_order: number;
}

export interface RoutineTemplate {
  id: string;
  user_id: string;
  template_key: string;
  name: string;
  target_summary: string;
}

export interface RoutineBlock {
  id: string;
  user_id: string;
  template_id: string;
  time_slot: string;
  task_title: string;
  section: string;
  planned_minutes: number;
  sort_order: number;
}

export interface DailyStudyLog {
  id: string;
  user_id: string;
  log_date: string;
  quant_hours: number;
  varc_hours: number;
  dilr_hours: number;
  reading_hours: number;
  revision_hours: number;
  mock_hours: number;
  total_hours: number;
  notes: string;
}

export interface DailyChecklistItem {
  id: string;
  user_id: string;
  log_date: string;
  task_title: string;
  section: string;
  planned_minutes: number;
  actual_minutes: number;
  completed: boolean;
  sort_order: number;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  event_date: string;
  title: string;
  event_type: CalendarEventType;
  section: string;
  notes: string;
  completed: boolean;
}

export interface NoteItem {
  id: string;
  user_id: string;
  title: string;
  category: NoteCategory;
  content: string;
  is_pinned: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ImportHistoryItem {
  id: string;
  user_id: string;
  source_name: string;
  sheets_imported: string[];
  records_count: number;
  imported_at: string;
}

export interface CommandCenterDataset {
  settings: ProfileSettings;
  phases: PrepPhase[];
  weeklyPlans: WeeklyPlan[];
  topics: TopicItem[];
  mocks: MockTest[];
  mistakes: MistakeItem[];
  resources: FreeResource[];
  routineTemplates: RoutineTemplate[];
  routineBlocks: RoutineBlock[];
  dailyLogs: DailyStudyLog[];
  dailyChecklist: DailyChecklistItem[];
  calendarEvents: CalendarEvent[];
  notes: NoteItem[];
  importHistory: ImportHistoryItem[];
}
