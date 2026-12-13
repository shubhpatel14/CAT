import * as XLSX from "xlsx";
import type {
  CommandCenterDataset,
  MistakeCategory,
  MistakeSectionType,
  SectionType,
  WeekStatus,
} from "@/types/cat";
import { MISTAKE_CATEGORIES } from "@/lib/workbook-data";

function excelDateToISO(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "number") {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(
        parsed.d
      ).padStart(2, "0")}`;
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

function normalizeWeekStatus(raw: unknown): WeekStatus {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "done" || s === "completed") return "Completed";
  if (s === "in progress" || s === "in_progress") return "In Progress";
  return "Not Started";
}

function isTruthyCheck(raw: unknown): boolean {
  const s = String(raw ?? "").trim().toLowerCase();
  return s === "yes" || s === "true" || s === "1" || s === "✓" || s === "x";
}

export interface ParsedWorkbookImport {
  prepStartDate?: string;
  examDate?: string;
  weeklyPlans: Array<{
    week_number: number;
    phase_name: string;
    quant_syllabus: string;
    varc_assignment: string;
    dilr_assignment: string;
    tests_this_week: string;
    milestone_admin: string;
    target_hours_label: string;
    status: WeekStatus;
    personal_notes: string;
  }>;
  topics: Array<{
    section: SectionType;
    area: string;
    topic: string;
    subtopics: string;
    planned_week: string;
    concept_completed: boolean;
    practice_completed: boolean;
    pyqs_completed: boolean;
    confidence: number | null;
    revision_1_completed: boolean;
    revision_2_completed: boolean;
    personal_notes: string;
  }>;
  mocks: Array<{
    mock_number: number;
    mock_date: string;
    mock_series: string;
    varc_attempts: number;
    varc_score: number;
    dilr_attempts: number;
    dilr_score: number;
    qa_attempts: number;
    qa_score: number;
    percentile: number | null;
    analysis_completed: boolean;
    biggest_lesson: string;
    is_example: boolean;
  }>;
  mistakes: Array<{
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
    is_example: boolean;
  }>;
  resources: Array<{
    section: string;
    resource_name: string;
    recommended_usage: string;
    url: string;
  }>;
  sheetsFound: string[];
}

export function parseWorkbookFile(buffer: ArrayBuffer): ParsedWorkbookImport {
  const wb = XLSX.read(buffer, { type: "array" });
  const result: ParsedWorkbookImport = {
    weeklyPlans: [],
    topics: [],
    mocks: [],
    mistakes: [],
    resources: [],
    sheetsFound: wb.SheetNames,
  };

  // 1. Start Here
  const startSheet = wb.Sheets["Start Here"];
  if (startSheet) {
    const startISO = excelDateToISO(startSheet["B4"]?.v);
    const examISO = excelDateToISO(startSheet["B5"]?.v);
    if (startISO) result.prepStartDate = startISO;
    if (examISO) result.examDate = examISO;
  }

  // 2. Weekly Plan
  const weekSheet = wb.Sheets["Weekly Plan"];
  if (weekSheet) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(weekSheet, {
      header: 1,
      defval: "",
    });
    for (let i = 4; i < rows.length; i++) {
      const row = rows[i];
      const wk = Number(row[0]);
      if (!Number.isInteger(wk) || wk < 1 || wk > 52) continue;
      result.weeklyPlans.push({
        week_number: wk,
        phase_name: String(row[4] || ""),
        quant_syllabus: String(row[5] || ""),
        varc_assignment: String(row[6] || ""),
        dilr_assignment: String(row[7] || ""),
        tests_this_week: String(row[8] || ""),
        milestone_admin: String(row[9] || ""),
        target_hours_label: String(row[10] || ""),
        status: normalizeWeekStatus(row[11]),
        personal_notes: String(row[12] || ""),
      });
    }
  }

  // 3. Topic Tracker
  const topicSheet = wb.Sheets["Topic Tracker"];
  if (topicSheet) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(topicSheet, {
      header: 1,
      defval: "",
    });
    for (let i = 10; i < rows.length; i++) {
      const row = rows[i];
      const sec = String(row[0] || "").trim();
      if (sec !== "Quant" && sec !== "VARC" && sec !== "DILR") continue;
      const topic = String(row[2] || "").trim();
      if (!topic) continue;
      const confNum = Number(row[8]);
      result.topics.push({
        section: sec as SectionType,
        area: String(row[1] || ""),
        topic,
        subtopics: String(row[3] || ""),
        planned_week: String(row[4] || ""),
        concept_completed: isTruthyCheck(row[5]),
        practice_completed: isTruthyCheck(row[6]),
        pyqs_completed: isTruthyCheck(row[7]),
        confidence:
          Number.isFinite(confNum) && confNum >= 1 && confNum <= 5
            ? confNum
            : null,
        revision_1_completed: isTruthyCheck(row[9]),
        revision_2_completed: isTruthyCheck(row[10]),
        personal_notes: String(row[11] || ""),
      });
    }
  }

  // 4. Mock Tracker
  const mockSheet = wb.Sheets["Mock Tracker"];
  if (mockSheet) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(mockSheet, {
      header: 1,
      defval: "",
    });
    for (let i = 5; i < rows.length; i++) {
      const row = rows[i];
      const mockName = String(row[2] || "").trim();
      const dateISO = excelDateToISO(row[1]);
      if (!mockName && !dateISO) continue;
      const num = Number(row[0]) || result.mocks.length + 1;
      const pct = row[11] === "" || row[11] === null ? null : Number(row[11]);
      result.mocks.push({
        mock_number: num,
        mock_date: dateISO || new Date().toISOString().slice(0, 10),
        mock_series: mockName || `Mock ${num}`,
        varc_attempts: Number(row[3]) || 0,
        varc_score: Number(row[4]) || 0,
        dilr_attempts: Number(row[5]) || 0,
        dilr_score: Number(row[6]) || 0,
        qa_attempts: Number(row[7]) || 0,
        qa_score: Number(row[8]) || 0,
        percentile: pct !== null && Number.isFinite(pct) ? pct : null,
        analysis_completed: isTruthyCheck(row[12]),
        biggest_lesson: String(row[13] || ""),
        is_example: mockName.toLowerCase().startsWith("example:"),
      });
    }
  }

  // 5. Mistake Log
  const mistakeSheet = wb.Sheets["Mistake Log"];
  if (mistakeSheet) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(mistakeSheet, {
      header: 1,
      defval: "",
    });
    for (let i = 5; i < rows.length; i++) {
      const row = rows[i];
      const source = String(row[1] || "").trim();
      const topic = String(row[3] || "").trim();
      if (!source && !topic) continue;
      const dateISO =
        excelDateToISO(row[0]) || new Date().toISOString().slice(0, 10);
      const secRaw = String(row[2] || "QA").trim().toUpperCase();
      const section: MistakeSectionType =
        secRaw === "VARC" ? "VARC" : secRaw === "DILR" ? "DILR" : "QA";
      const typeRaw = String(row[5] || "Concept gap").trim();
      const mistake_type: MistakeCategory = MISTAKE_CATEGORIES.includes(
        typeRaw as MistakeCategory
      )
        ? (typeRaw as MistakeCategory)
        : "Concept gap";
      const revisitISO = excelDateToISO(row[8]) || dateISO;
      result.mistakes.push({
        mistake_date: dateISO,
        source: source || "Imported",
        section,
        topic: topic || "General",
        question_ref: String(row[4] || ""),
        mistake_type,
        what_went_wrong: String(row[6] || ""),
        rule_for_next_time: String(row[7] || ""),
        revisit_date: revisitISO,
        resolved: isTruthyCheck(row[9]),
        is_example: source.toLowerCase().startsWith("example:"),
      });
    }
  }

  // 6. Free Resources
  const resSheet = wb.Sheets["Free Resources"];
  if (resSheet) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(resSheet, {
      header: 1,
      defval: "",
    });
    for (let i = 5; i < rows.length; i++) {
      const row = rows[i];
      const sec = String(row[0] || "").trim();
      const name = String(row[1] || "").trim();
      if (!sec || !name) continue;
      const cellRef = XLSX.utils.encode_cell({ r: i, c: 3 });
      const cell = resSheet[cellRef] as XLSX.CellObject | undefined;
      const link = cell?.l?.Target || String(row[3] || "");
      result.resources.push({
        section: sec,
        resource_name: name,
        recommended_usage: String(row[2] || ""),
        url: link.startsWith("http") ? link : "",
      });
    }
  }

  return result;
}

export function exportDatasetToExcel(dataset: CommandCenterDataset) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Start Here
  const startRows = [
    ["CAT 2027 · 52-Week Study Planner"],
    ["Exported from CAT 2027 Command Center"],
    [],
    ["Preparation start date", dataset.settings.prep_start_date],
    ["Expected CAT 2027 date", dataset.settings.exam_date],
    ["Target percentile", dataset.settings.target_percentile],
    [],
    ["Phase", "Weeks", "Description", "Hours / week"],
    ...dataset.phases.map((p) => [
      p.name,
      `${p.start_week}–${p.end_week}`,
      p.description,
      p.hours_per_week,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(startRows),
    "Start Here"
  );

  // Sheet 2: Weekly Plan
  const weeklyRows = [
    [
      "Week",
      "Phase",
      "Quant Syllabus",
      "VARC",
      "DILR",
      "Tests",
      "Milestone",
      "Hrs Target",
      "Actual Hrs",
      "Status",
      "My Notes",
      "Review Completed",
      "Review Learnings",
    ],
    ...dataset.weeklyPlans
      .slice()
      .sort((a, b) => a.week_number - b.week_number)
      .map((w) => [
        w.week_number,
        w.phase_name,
        w.quant_syllabus,
        w.varc_assignment,
        w.dilr_assignment,
        w.tests_this_week,
        w.milestone_admin,
        w.target_hours_label,
        w.actual_hours,
        w.status,
        w.personal_notes,
        w.review_completed,
        w.review_learned,
      ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(weeklyRows),
    "Weekly Plan"
  );

  // Sheet 3: Topic Tracker
  const topicRows = [
    [
      "Section",
      "Area",
      "Topic",
      "Subtopics",
      "Plan Week",
      "Concept",
      "Practice",
      "PYQs",
      "Confidence",
      "Revision 1",
      "Revision 2",
      "Notes",
    ],
    ...dataset.topics
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((t) => [
        t.section,
        t.area,
        t.topic,
        t.subtopics,
        t.planned_week,
        t.concept_completed ? "Yes" : "No",
        t.practice_completed ? "Yes" : "No",
        t.pyqs_completed ? "Yes" : "No",
        t.confidence ?? "",
        t.revision_1_completed ? "Yes" : "No",
        t.revision_2_completed ? "Yes" : "No",
        t.personal_notes,
      ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(topicRows),
    "Topic Tracker"
  );

  // Sheet 4: Mock Tracker
  const mockRows = [
    [
      "Mock #",
      "Date",
      "Mock Series",
      "VARC Attempts",
      "VARC Score",
      "DILR Attempts",
      "DILR Score",
      "QA Attempts",
      "QA Score",
      "Total Attempts",
      "Total Score",
      "Percentile",
      "Analysis Done",
      "Biggest Lesson",
      "Is Example",
    ],
    ...dataset.mocks.map((m) => [
      m.mock_number,
      m.mock_date,
      m.mock_series,
      m.varc_attempts,
      m.varc_score,
      m.dilr_attempts,
      m.dilr_score,
      m.qa_attempts,
      m.qa_score,
      m.total_attempts,
      m.total_score,
      m.percentile ?? "",
      m.analysis_completed ? "Yes" : "No",
      m.biggest_lesson,
      m.is_example ? "Yes" : "No",
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(mockRows),
    "Mock Tracker"
  );

  // Sheet 5: Mistake Log
  const mistakeRows = [
    [
      "Date",
      "Source",
      "Section",
      "Topic",
      "Question Ref",
      "Mistake Type",
      "What Went Wrong",
      "Rule For Next Time",
      "Revisit Date",
      "Resolved",
      "Is Example",
    ],
    ...dataset.mistakes.map((m) => [
      m.mistake_date,
      m.source,
      m.section,
      m.topic,
      m.question_ref,
      m.mistake_type,
      m.what_went_wrong,
      m.rule_for_next_time,
      m.revisit_date,
      m.resolved ? "Yes" : "No",
      m.is_example ? "Yes" : "No",
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(mistakeRows),
    "Mistake Log"
  );

  // Sheet 6: Free Resources
  const resRows = [
    ["Section", "Resource", "Recommended Usage", "URL", "Status", "Notes"],
    ...dataset.resources.map((r) => [
      r.section,
      r.resource_name,
      r.recommended_usage,
      r.url,
      r.status,
      r.personal_notes,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(resRows),
    "Free Resources"
  );

  // Sheet 7: Daily Study Logs
  const dailyRows = [
    [
      "Date",
      "Quant Hrs",
      "VARC Hrs",
      "DILR Hrs",
      "Reading Hrs",
      "Revision Hrs",
      "Mock Hrs",
      "Total Hrs",
      "Notes",
    ],
    ...dataset.dailyLogs.map((d) => [
      d.log_date,
      d.quant_hours,
      d.varc_hours,
      d.dilr_hours,
      d.reading_hours,
      d.revision_hours,
      d.mock_hours,
      d.total_hours,
      d.notes,
    ]),
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(dailyRows),
    "Daily Study Logs"
  );

  XLSX.writeFile(wb, "CAT_2027_Command_Center_Export.xlsx");
}

export function exportRowsToCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
) {
  const escape = (val: unknown) => {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers, ...rows].map((r) => r.map(escape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
