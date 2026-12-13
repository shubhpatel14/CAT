import { NextRequest, NextResponse } from "next/server";
import { readLocalDataset, writeLocalDataset } from "@/lib/local-db-server";
import { buildInitialDataset } from "@/lib/seed-builder";
import { addDaysISO } from "@/lib/utils";
import type { ParsedWorkbookImport } from "@/lib/excel-io";
import type {
  CalendarEvent,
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

export async function GET() {
  const data = readLocalDataset();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action: string;
      payload?: Record<string, unknown>;
    };
    const ds = readLocalDataset();
    const now = new Date().toISOString();

    switch (body.action) {
      case "updateSettings": {
        const patch = body.payload as Partial<ProfileSettings>;
        ds.settings = { ...ds.settings, ...patch, updated_at: now };
        writeLocalDataset(ds);
        return NextResponse.json(ds.settings);
      }

      case "updateWeeklyPlan": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<WeeklyPlan>;
        };
        const idx = ds.weeklyPlans.findIndex((w) => w.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Week not found" }, { status: 404 });
        ds.weeklyPlans[idx] = {
          ...ds.weeklyPlans[idx],
          ...patch,
          updated_at: now,
        };
        writeLocalDataset(ds);
        return NextResponse.json(ds.weeklyPlans[idx]);
      }

      case "updateTopic": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<TopicItem>;
        };
        const idx = ds.topics.findIndex((t) => t.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Topic not found" }, { status: 404 });
        ds.topics[idx] = { ...ds.topics[idx], ...patch, updated_at: now };
        writeLocalDataset(ds);
        return NextResponse.json(ds.topics[idx]);
      }

      case "createTopic": {
        const input = body.payload as Omit<
          TopicItem,
          "id" | "user_id" | "updated_at"
        >;
        const exists = ds.topics.some(
          (t) =>
            t.section === input.section &&
            t.topic.toLowerCase() === input.topic.trim().toLowerCase()
        );
        if (exists) {
          return NextResponse.json(
            { error: "Topic already exists in this section" },
            { status: 409 }
          );
        }
        const created: TopicItem = {
          ...input,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          sort_order: ds.topics.length + 1,
          updated_at: now,
        };
        ds.topics.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "deleteTopic": {
        const { id } = body.payload as { id: string };
        ds.topics = ds.topics.filter((t) => t.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "createMock": {
        const input = body.payload as Omit<
          MockTest,
          "id" | "user_id" | "total_attempts" | "total_score" | "created_at" | "updated_at"
        >;
        const created: MockTest = {
          ...input,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          total_attempts:
            Number(input.varc_attempts || 0) +
            Number(input.dilr_attempts || 0) +
            Number(input.qa_attempts || 0),
          total_score:
            Number(input.varc_score || 0) +
            Number(input.dilr_score || 0) +
            Number(input.qa_score || 0),
          created_at: now,
          updated_at: now,
        };
        ds.mocks.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "updateMock": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<MockTest>;
        };
        const idx = ds.mocks.findIndex((m) => m.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Mock not found" }, { status: 404 });
        const merged = { ...ds.mocks[idx], ...patch, updated_at: now };
        merged.total_attempts =
          Number(merged.varc_attempts || 0) +
          Number(merged.dilr_attempts || 0) +
          Number(merged.qa_attempts || 0);
        merged.total_score =
          Number(merged.varc_score || 0) +
          Number(merged.dilr_score || 0) +
          Number(merged.qa_score || 0);
        ds.mocks[idx] = merged;
        writeLocalDataset(ds);
        return NextResponse.json(merged);
      }

      case "deleteMock": {
        const { id } = body.payload as { id: string };
        ds.mocks = ds.mocks.filter((m) => m.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "createMistake": {
        const input = body.payload as Omit<
          MistakeItem,
          "id" | "user_id" | "created_at" | "updated_at"
        >;
        const revisitDate =
          input.revisit_date || addDaysISO(input.mistake_date, 7);
        const created: MistakeItem = {
          ...input,
          revisit_date: revisitDate,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          created_at: now,
          updated_at: now,
        };
        ds.mistakes.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "updateMistake": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<MistakeItem>;
        };
        const idx = ds.mistakes.findIndex((m) => m.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Mistake not found" }, { status: 404 });
        ds.mistakes[idx] = { ...ds.mistakes[idx], ...patch, updated_at: now };
        writeLocalDataset(ds);
        return NextResponse.json(ds.mistakes[idx]);
      }

      case "deleteMistake": {
        const { id } = body.payload as { id: string };
        ds.mistakes = ds.mistakes.filter((m) => m.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "createResource": {
        const input = body.payload as Omit<
          FreeResource,
          "id" | "user_id" | "sort_order"
        >;
        const created: FreeResource = {
          ...input,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          sort_order: ds.resources.length + 1,
        };
        ds.resources.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "updateResource": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<FreeResource>;
        };
        const idx = ds.resources.findIndex((r) => r.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Resource not found" }, { status: 404 });
        ds.resources[idx] = { ...ds.resources[idx], ...patch };
        writeLocalDataset(ds);
        return NextResponse.json(ds.resources[idx]);
      }

      case "deleteResource": {
        const { id } = body.payload as { id: string };
        ds.resources = ds.resources.filter((r) => r.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "upsertDailyLog": {
        const input = body.payload as Omit<
          DailyStudyLog,
          "id" | "user_id" | "total_hours"
        >;
        const total = Number(
          (
            Number(input.quant_hours || 0) +
            Number(input.varc_hours || 0) +
            Number(input.dilr_hours || 0) +
            Number(input.reading_hours || 0) +
            Number(input.revision_hours || 0) +
            Number(input.mock_hours || 0)
          ).toFixed(2)
        );
        const idx = ds.dailyLogs.findIndex(
          (l) => l.log_date === input.log_date
        );
        if (idx >= 0) {
          ds.dailyLogs[idx] = {
            ...ds.dailyLogs[idx],
            ...input,
            total_hours: total,
          };
          writeLocalDataset(ds);
          return NextResponse.json(ds.dailyLogs[idx]);
        } else {
          const created: DailyStudyLog = {
            ...input,
            id: crypto.randomUUID(),
            user_id: ds.settings.user_id,
            total_hours: total,
          };
          ds.dailyLogs.push(created);
          writeLocalDataset(ds);
          return NextResponse.json(created);
        }
      }

      case "upsertChecklistItem": {
        const input = body.payload as Partial<DailyChecklistItem> & {
          log_date: string;
          task_title: string;
        };
        if (input.id) {
          const idx = ds.dailyChecklist.findIndex((c) => c.id === input.id);
          if (idx >= 0) {
            ds.dailyChecklist[idx] = { ...ds.dailyChecklist[idx], ...input };
            writeLocalDataset(ds);
            return NextResponse.json(ds.dailyChecklist[idx]);
          }
        }
        const created: DailyChecklistItem = {
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          log_date: input.log_date,
          task_title: input.task_title,
          section: input.section || "General",
          planned_minutes: Number(input.planned_minutes || 45),
          actual_minutes: Number(input.actual_minutes || 0),
          completed: Boolean(input.completed),
          sort_order: ds.dailyChecklist.length + 1,
        };
        ds.dailyChecklist.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "deleteChecklistItem": {
        const { id } = body.payload as { id: string };
        ds.dailyChecklist = ds.dailyChecklist.filter((c) => c.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "createRoutineBlock": {
        const input = body.payload as Omit<RoutineBlock, "id" | "user_id">;
        const created: RoutineBlock = {
          ...input,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
        };
        ds.routineBlocks.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "updateRoutineBlock": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<RoutineBlock>;
        };
        const idx = ds.routineBlocks.findIndex((b) => b.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Block not found" }, { status: 404 });
        ds.routineBlocks[idx] = { ...ds.routineBlocks[idx], ...patch };
        writeLocalDataset(ds);
        return NextResponse.json(ds.routineBlocks[idx]);
      }

      case "deleteRoutineBlock": {
        const { id } = body.payload as { id: string };
        ds.routineBlocks = ds.routineBlocks.filter((b) => b.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "createCalendarEvent": {
        const input = body.payload as Omit<CalendarEvent, "id" | "user_id">;
        const created: CalendarEvent = {
          ...input,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
        };
        ds.calendarEvents.push(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "updateCalendarEvent": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<CalendarEvent>;
        };
        const idx = ds.calendarEvents.findIndex((e) => e.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Event not found" }, { status: 404 });
        ds.calendarEvents[idx] = { ...ds.calendarEvents[idx], ...patch };
        writeLocalDataset(ds);
        return NextResponse.json(ds.calendarEvents[idx]);
      }

      case "deleteCalendarEvent": {
        const { id } = body.payload as { id: string };
        ds.calendarEvents = ds.calendarEvents.filter((e) => e.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "createNote": {
        const input = body.payload as Omit<
          NoteItem,
          "id" | "user_id" | "created_at" | "updated_at"
        >;
        const created: NoteItem = {
          ...input,
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          created_at: now,
          updated_at: now,
        };
        ds.notes.unshift(created);
        writeLocalDataset(ds);
        return NextResponse.json(created);
      }

      case "updateNote": {
        const { id, patch } = body.payload as {
          id: string;
          patch: Partial<NoteItem>;
        };
        const idx = ds.notes.findIndex((n) => n.id === id);
        if (idx === -1)
          return NextResponse.json({ error: "Note not found" }, { status: 404 });
        ds.notes[idx] = { ...ds.notes[idx], ...patch, updated_at: now };
        writeLocalDataset(ds);
        return NextResponse.json(ds.notes[idx]);
      }

      case "deleteNote": {
        const { id } = body.payload as { id: string };
        ds.notes = ds.notes.filter((n) => n.id !== id);
        writeLocalDataset(ds);
        return NextResponse.json({ ok: true });
      }

      case "importWorkbook": {
        const { parsed, sourceName } = body.payload as {
          parsed: ParsedWorkbookImport;
          sourceName: string;
        };
        let importedCount = 0;

        if (parsed.prepStartDate) {
          ds.settings.prep_start_date = parsed.prepStartDate;
        }
        if (parsed.examDate) {
          ds.settings.exam_date = parsed.examDate;
        }

        for (const wp of parsed.weeklyPlans) {
          const idx = ds.weeklyPlans.findIndex(
            (w) => w.week_number === wp.week_number
          );
          if (idx >= 0) {
            ds.weeklyPlans[idx] = {
              ...ds.weeklyPlans[idx],
              quant_syllabus: wp.quant_syllabus || ds.weeklyPlans[idx].quant_syllabus,
              varc_assignment: wp.varc_assignment || ds.weeklyPlans[idx].varc_assignment,
              dilr_assignment: wp.dilr_assignment || ds.weeklyPlans[idx].dilr_assignment,
              tests_this_week: wp.tests_this_week || ds.weeklyPlans[idx].tests_this_week,
              milestone_admin: wp.milestone_admin || ds.weeklyPlans[idx].milestone_admin,
              status: wp.status,
              personal_notes: wp.personal_notes || ds.weeklyPlans[idx].personal_notes,
              updated_at: now,
            };
            importedCount += 1;
          }
        }

        for (const tp of parsed.topics) {
          const idx = ds.topics.findIndex(
            (t) =>
              t.section === tp.section &&
              t.topic.toLowerCase() === tp.topic.toLowerCase()
          );
          if (idx >= 0) {
            ds.topics[idx] = {
              ...ds.topics[idx],
              concept_completed: tp.concept_completed || ds.topics[idx].concept_completed,
              practice_completed: tp.practice_completed || ds.topics[idx].practice_completed,
              pyqs_completed: tp.pyqs_completed || ds.topics[idx].pyqs_completed,
              confidence: tp.confidence ?? ds.topics[idx].confidence,
              revision_1_completed: tp.revision_1_completed || ds.topics[idx].revision_1_completed,
              revision_2_completed: tp.revision_2_completed || ds.topics[idx].revision_2_completed,
              personal_notes: tp.personal_notes || ds.topics[idx].personal_notes,
              updated_at: now,
            };
          } else {
            ds.topics.push({
              id: crypto.randomUUID(),
              user_id: ds.settings.user_id,
              section: tp.section,
              area: tp.area,
              topic: tp.topic,
              subtopics: tp.subtopics,
              planned_week: tp.planned_week,
              planned_week_start: null,
              planned_week_end: null,
              sort_order: ds.topics.length + 1,
              concept_completed: tp.concept_completed,
              practice_completed: tp.practice_completed,
              pyqs_completed: tp.pyqs_completed,
              confidence: tp.confidence,
              revision_1_completed: tp.revision_1_completed,
              revision_2_completed: tp.revision_2_completed,
              revision_1_due_date: null,
              revision_2_due_date: null,
              personal_notes: tp.personal_notes,
              updated_at: now,
            });
          }
          importedCount += 1;
        }

        for (const mk of parsed.mocks) {
          const duplicate = ds.mocks.some(
            (m) =>
              m.mock_number === mk.mock_number &&
              m.mock_series.toLowerCase() === mk.mock_series.toLowerCase()
          );
          if (!duplicate) {
            ds.mocks.push({
              id: crypto.randomUUID(),
              user_id: ds.settings.user_id,
              ...mk,
              total_attempts:
                mk.varc_attempts + mk.dilr_attempts + mk.qa_attempts,
              total_score: mk.varc_score + mk.dilr_score + mk.qa_score,
              wrong_questions: "",
              skipped_questions: "",
              time_consuming_questions: "",
              section_performance_notes: "",
              time_management_issues: "",
              set_selection_mistakes: "",
              key_lessons: "",
              action_points: "",
              created_at: now,
              updated_at: now,
            });
            importedCount += 1;
          }
        }

        for (const ms of parsed.mistakes) {
          const duplicate = ds.mistakes.some(
            (m) =>
              m.mistake_date === ms.mistake_date &&
              m.source.toLowerCase() === ms.source.toLowerCase() &&
              m.question_ref.toLowerCase() === ms.question_ref.toLowerCase() &&
              m.topic.toLowerCase() === ms.topic.toLowerCase()
          );
          if (!duplicate) {
            ds.mistakes.push({
              id: crypto.randomUUID(),
              user_id: ds.settings.user_id,
              ...ms,
              repeat_count: 1,
              reattempt_count: 0,
              mock_test_id: null,
              created_at: now,
              updated_at: now,
            });
            importedCount += 1;
          }
        }

        for (const rs of parsed.resources) {
          const duplicate = ds.resources.some(
            (r) =>
              r.section.toLowerCase() === rs.section.toLowerCase() &&
              r.resource_name.toLowerCase() === rs.resource_name.toLowerCase()
          );
          if (!duplicate && rs.url) {
            ds.resources.push({
              id: crypto.randomUUID(),
              user_id: ds.settings.user_id,
              section: rs.section,
              resource_name: rs.resource_name,
              recommended_usage: rs.recommended_usage,
              url: rs.url,
              status: "Not Started",
              personal_notes: "",
              is_default: false,
              sort_order: ds.resources.length + 1,
            });
            importedCount += 1;
          }
        }

        ds.importHistory.unshift({
          id: crypto.randomUUID(),
          user_id: ds.settings.user_id,
          source_name: sourceName || "Uploaded Excel Workbook",
          sheets_imported: parsed.sheetsFound,
          records_count: importedCount,
          imported_at: now,
        });

        writeLocalDataset(ds);
        return NextResponse.json({ importedCount, dataset: ds });
      }

      case "resetWorkbook": {
        const fresh = buildInitialDataset(
          ds.settings.user_id,
          ds.settings.display_name
        );
        writeLocalDataset(fresh);
        return NextResponse.json(fresh);
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${body.action}` },
          { status: 400 }
        );
    }
  } catch (err) {
    console.error("Local DB API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
