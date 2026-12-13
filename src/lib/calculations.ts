import { addDaysISO, diffDaysISO, todayISO } from "@/lib/utils";
import { MISTAKE_CATEGORIES } from "@/lib/workbook-data";
import type {
  CommandCenterDataset,
  DailyStudyLog,
  MistakeCategory,
  MistakeItem,
  MockTest,
  PrepPhase,
  SectionType,
  TopicItem,
  WeeklyPlan,
} from "@/types/cat";

/**
 * Topic completion model:
 * A topic is NOT considered fully completed merely because Concept is checked.
 * Each topic has 4 core mastery stages (Concept, Practice, PYQs, Revision 1)
 * plus optional Revision 2 bonus.
 * A topic is "fully completed" only when Concept + Practice + PYQs + Revision 1 are all done.
 */
export function getTopicStageScore(topic: TopicItem): number {
  let done = 0;
  if (topic.concept_completed) done += 1;
  if (topic.practice_completed) done += 1;
  if (topic.pyqs_completed) done += 1;
  if (topic.revision_1_completed) done += 1;
  return done / 4;
}

export function isTopicFullyCompleted(topic: TopicItem): boolean {
  return (
    topic.concept_completed &&
    topic.practice_completed &&
    topic.pyqs_completed &&
    topic.revision_1_completed
  );
}

export function isTopicSyllabusLearned(topic: TopicItem): boolean {
  return topic.concept_completed && topic.practice_completed && topic.pyqs_completed;
}

export function getWeekDates(prepStartDate: string, weekNumber: number) {
  const startDate = addDaysISO(prepStartDate, (weekNumber - 1) * 7);
  const endDate = addDaysISO(startDate, 6);
  return { startDate, endDate };
}

export function getCurrentWeekNumber(
  prepStartDate: string,
  referenceDate: string = todayISO()
): number {
  const daysElapsed = diffDaysISO(referenceDate, prepStartDate);
  if (daysElapsed < 0) return 1;
  const week = Math.floor(daysElapsed / 7) + 1;
  return Math.min(52, Math.max(1, week));
}

export function getStudyStreak(logs: DailyStudyLog[], referenceDate: string = todayISO()): number {
  const activeDates = new Set(
    logs.filter((l) => Number(l.total_hours) > 0).map((l) => l.log_date)
  );
  if (activeDates.size === 0) return 0;

  let streak = 0;
  let cursor = referenceDate;

  // If today hasn't been logged yet, allow streak ending yesterday
  if (!activeDates.has(cursor)) {
    cursor = addDaysISO(cursor, -1);
    if (!activeDates.has(cursor)) return 0;
  }

  while (activeDates.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function getDaysStudiedThisMonth(
  logs: DailyStudyLog[],
  referenceDate: string = todayISO()
): number {
  const monthPrefix = referenceDate.slice(0, 7);
  return logs.filter(
    (l) => l.log_date.startsWith(monthPrefix) && Number(l.total_hours) > 0
  ).length;
}

export function getWeekLoggedHours(
  logs: DailyStudyLog[],
  prepStartDate: string,
  weekNumber: number
): number {
  const { startDate, endDate } = getWeekDates(prepStartDate, weekNumber);
  return logs
    .filter((l) => l.log_date >= startDate && l.log_date <= endDate)
    .reduce((sum, l) => sum + Number(l.total_hours || 0), 0);
}

export function getSectionStats(topics: TopicItem[], section: SectionType) {
  const list = topics.filter((t) => t.section === section);
  const total = list.length;
  if (total === 0) {
    return {
      section,
      total: 0,
      conceptDone: 0,
      practiceDone: 0,
      pyqsDone: 0,
      rev1Done: 0,
      rev2Done: 0,
      fullyCompleted: 0,
      completionPct: 0,
      avgConfidence: null as number | null,
      weakCount: 0,
    };
  }

  const conceptDone = list.filter((t) => t.concept_completed).length;
  const practiceDone = list.filter((t) => t.practice_completed).length;
  const pyqsDone = list.filter((t) => t.pyqs_completed).length;
  const rev1Done = list.filter((t) => t.revision_1_completed).length;
  const rev2Done = list.filter((t) => t.revision_2_completed).length;
  const fullyCompleted = list.filter(isTopicFullyCompleted).length;

  const avgStage =
    list.reduce((sum, t) => sum + getTopicStageScore(t), 0) / total;
  const rated = list.filter((t) => t.confidence !== null && t.confidence !== undefined);
  const avgConfidence =
    rated.length > 0
      ? Number(
          (
            rated.reduce((sum, t) => sum + Number(t.confidence || 0), 0) /
            rated.length
          ).toFixed(1)
        )
      : null;

  const weakCount = list.filter(
    (t) => t.confidence !== null && t.confidence <= 2
  ).length;

  return {
    section,
    total,
    conceptDone,
    practiceDone,
    pyqsDone,
    rev1Done,
    rev2Done,
    fullyCompleted,
    completionPct: Math.round(avgStage * 100),
    avgConfidence,
    weakCount,
  };
}

export function getRealMocks(mocks: MockTest[]): MockTest[] {
  return mocks
    .filter((m) => !m.is_example)
    .sort((a, b) => a.mock_number - b.mock_number);
}

export function getRealMistakes(mistakes: MistakeItem[]): MistakeItem[] {
  return mistakes.filter((m) => !m.is_example);
}

export function getMockMetrics(mocks: MockTest[]) {
  const realMocks = getRealMocks(mocks);
  if (realMocks.length === 0) {
    return {
      totalMocks: 0,
      avgScore: null as number | null,
      bestScore: null as number | null,
      latestScore: null as number | null,
      avgPercentile: null as number | null,
      bestPercentile: null as number | null,
      avgVarc: null as number | null,
      avgDilr: null as number | null,
      avgQa: null as number | null,
    };
  }

  const totalMocks = realMocks.length;
  const sumScore = realMocks.reduce((s, m) => s + Number(m.total_score || 0), 0);
  const bestScore = Math.max(...realMocks.map((m) => Number(m.total_score || 0)));
  const latest = realMocks[realMocks.length - 1];

  const withPct = realMocks.filter((m) => m.percentile !== null && m.percentile !== undefined);
  const avgPercentile =
    withPct.length > 0
      ? Number(
          (
            withPct.reduce((s, m) => s + Number(m.percentile || 0), 0) /
            withPct.length
          ).toFixed(2)
        )
      : null;
  const bestPercentile =
    withPct.length > 0
      ? Math.max(...withPct.map((m) => Number(m.percentile || 0)))
      : null;

  return {
    totalMocks,
    avgScore: Number((sumScore / totalMocks).toFixed(1)),
    bestScore,
    latestScore: Number(latest.total_score),
    avgPercentile,
    bestPercentile,
    avgVarc: Number(
      (
        realMocks.reduce((s, m) => s + Number(m.varc_score || 0), 0) /
        totalMocks
      ).toFixed(1)
    ),
    avgDilr: Number(
      (
        realMocks.reduce((s, m) => s + Number(m.dilr_score || 0), 0) /
        totalMocks
      ).toFixed(1)
    ),
    avgQa: Number(
      (
        realMocks.reduce((s, m) => s + Number(m.qa_score || 0), 0) / totalMocks
      ).toFixed(1)
    ),
  };
}

export function getMistakeDistribution(mistakes: MistakeItem[]) {
  const real = getRealMistakes(mistakes);
  const counts: Record<MistakeCategory, number> = {
    "Concept gap": 0,
    "Calculation error": 0,
    "Misread question": 0,
    "Time sink": 0,
    "Wrong guess": 0,
    "Option elimination": 0,
    "Set selection": 0,
  };
  for (const m of real) {
    if (m.mistake_type in counts) {
      counts[m.mistake_type] += Math.max(1, m.repeat_count || 1);
    }
  }
  return MISTAKE_CATEGORIES.map((category) => ({
    category,
    count: counts[category],
  }));
}

export function getConfidenceDistribution(topics: TopicItem[]) {
  const buckets = [
    { rating: "Unrated", count: 0, level: 0 },
    { rating: "1 · Lost", count: 0, level: 1 },
    { rating: "2 · Weak", count: 0, level: 2 },
    { rating: "3 · Average", count: 0, level: 3 },
    { rating: "4 · Good", count: 0, level: 4 },
    { rating: "5 · Teach it", count: 0, level: 5 },
  ];
  for (const t of topics) {
    if (!t.confidence) {
      buckets[0].count += 1;
    } else {
      const idx = Math.min(5, Math.max(1, t.confidence));
      buckets[idx].count += 1;
    }
  }
  return buckets;
}

export function getPhaseProgress(
  phase: PrepPhase,
  weeklyPlans: WeeklyPlan[],
  topics: TopicItem[],
  prepStartDate: string
) {
  const phaseWeeks = weeklyPlans.filter(
    (w) => w.week_number >= phase.start_week && w.week_number <= phase.end_week
  );
  const phaseTopics = topics.filter(
    (t) =>
      t.planned_week_start !== null &&
      t.planned_week_start >= phase.start_week &&
      t.planned_week_start <= phase.end_week
  );

  const completedWeeks = phaseWeeks.filter((w) => w.status === "Completed").length;
  const inProgressWeeks = phaseWeeks.filter((w) => w.status === "In Progress").length;

  const milestonesWithText = phaseWeeks.filter(
    (w) => w.milestone_admin.trim().length > 0 || w.tests_this_week.trim().length > 0
  );
  const completedMilestones = milestonesWithText.filter(
    (w) => w.status === "Completed"
  ).length;

  // Compute progress strictly from actual completed activities (weeks + topics), never time elapsed
  const weekActivityScore =
    phaseWeeks.length > 0
      ? (completedWeeks + inProgressWeeks * 0.4) / phaseWeeks.length
      : 0;
  const topicActivityScore =
    phaseTopics.length > 0
      ? phaseTopics.reduce((s, t) => s + getTopicStageScore(t), 0) /
        phaseTopics.length
      : weekActivityScore;

  const progressPct = Math.round(
    (phaseTopics.length > 0
      ? weekActivityScore * 0.5 + topicActivityScore * 0.5
      : weekActivityScore) * 100
  );

  const startDate = addDaysISO(prepStartDate, phase.start_offset_days);
  const endDate = addDaysISO(prepStartDate, phase.end_offset_days);

  const pendingItems: string[] = [];
  for (const w of phaseWeeks) {
    if (w.status !== "Completed") {
      pendingItems.push(`W${w.week_number}: ${w.quant_syllabus.slice(0, 65)}`);
    }
  }

  return {
    phase,
    startDate,
    endDate,
    totalWeeks: phaseWeeks.length,
    completedWeeks,
    topicsCount: phaseTopics.length,
    topicsCompletedCount: phaseTopics.filter(isTopicFullyCompleted).length,
    plannedMilestones: milestonesWithText.length,
    completedMilestones,
    progressPct,
    pendingWorkPreview: pendingItems.slice(0, 3),
  };
}

export function getMotivationalInsight(params: {
  daysLeft: number;
  overallCompletionPct: number;
  streak: number;
  totalMocks: number;
  overdueMistakes: number;
  weeksDone: number;
}): string {
  const {
    daysLeft,
    overallCompletionPct,
    streak,
    totalMocks,
    overdueMistakes,
    weeksDone,
  } = params;

  if (overdueMistakes >= 5) {
    return `${overdueMistakes} mistakes are overdue for revisit. Clearing your Mistake Log before adding new problems gives the highest percentile ROI.`;
  }
  if (streak >= 7) {
    return `${streak}-day study streak active! Consistency compounds silently—keep showing up for daily RC + Quant practice.`;
  }
  if (overallCompletionPct === 0 && weeksDone === 0 && totalMocks === 0) {
    return `${daysLeft} days until CAT 2027. Start with Week 1 Diagnostic and log your first daily study session to establish momentum.`;
  }
  if (overallCompletionPct >= 75 && totalMocks >= 5) {
    return `${overallCompletionPct}% syllabus mastery across ${totalMocks} real mocks. Focus sharply on mock analysis and weak-topic precision.`;
  }
  return `${overallCompletionPct}% syllabus mastery with ${weeksDone}/52 weeks completed. Every topic checked through Concept + Practice + PYQs + Revision moves your baseline up.`;
}

export function computeDashboardSummary(
  dataset: CommandCenterDataset,
  referenceDate: string = todayISO()
) {
  const { settings, phases, weeklyPlans, topics, mocks, mistakes, dailyLogs, calendarEvents } =
    dataset;

  const daysLeft = Math.max(0, diffDaysISO(settings.exam_date, referenceDate));
  const currentWeekNumber = getCurrentWeekNumber(
    settings.prep_start_date,
    referenceDate
  );
  const currentWeek =
    weeklyPlans.find((w) => w.week_number === currentWeekNumber) ??
    weeklyPlans[0];
  const currentPhase =
    phases.find(
      (p) =>
        currentWeekNumber >= p.start_week && currentWeekNumber <= p.end_week
    ) ?? phases[0];

  const quantStats = getSectionStats(topics, "Quant");
  const varcStats = getSectionStats(topics, "VARC");
  const dilrStats = getSectionStats(topics, "DILR");

  const overallSyllabusPct =
    topics.length > 0
      ? Math.round(
          (topics.reduce((s, t) => s + getTopicStageScore(t), 0) /
            topics.length) *
            100
        )
      : 0;

  const weeksCompleted = weeklyPlans.filter(
    (w) => w.status === "Completed"
  ).length;
  const overallPrepPct = Math.round(
    overallSyllabusPct * 0.6 + (weeksCompleted / 52) * 100 * 0.4
  );

  const totalStudyHours = Number(
    dailyLogs
      .reduce((s, l) => s + Number(l.total_hours || 0), 0)
      .toFixed(1)
  );
  const streak = getStudyStreak(dailyLogs, referenceDate);
  const daysStudiedThisMonth = getDaysStudiedThisMonth(dailyLogs, referenceDate);

  const mockMetrics = getMockMetrics(mocks);
  const realMistakes = getRealMistakes(mistakes);
  const overdueMistakes = realMistakes.filter(
    (m) => !m.resolved && m.revisit_date <= referenceDate
  );
  const dueTodayOrOverdueMistakes = overdueMistakes.sort((a, b) =>
    a.revisit_date.localeCompare(b.revisit_date)
  );

  const pendingRevisions = topics.filter(
    (t) =>
      (isTopicSyllabusLearned(t) && !t.revision_1_completed) ||
      (t.revision_1_completed && !t.revision_2_completed) ||
      (t.confidence !== null && t.confidence <= 2)
  );

  const upcomingTests = calendarEvents
    .filter(
      (e) =>
        !e.completed &&
        e.event_date >= referenceDate &&
        (e.event_type === "mock_test" || e.event_type === "topic_test")
    )
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .slice(0, 5);

  const currentWeekHours = getWeekLoggedHours(
    dailyLogs,
    settings.prep_start_date,
    currentWeekNumber
  );

  const weeklyHoursSeries = Array.from({ length: 8 }, (_, idx) => {
    const wk = Math.max(1, currentWeekNumber - 7 + idx);
    const plan = weeklyPlans.find((w) => w.week_number === wk);
    const logged = getWeekLoggedHours(dailyLogs, settings.prep_start_date, wk);
    return {
      week: `W${wk}`,
      actual: Number(logged.toFixed(1)),
      target: plan ? plan.target_hours_min : 12,
    };
  });

  const realMocks = getRealMocks(mocks);
  const mockSeries = realMocks.map((m) => ({
    name: `#${m.mock_number}`,
    label: m.mock_series,
    date: m.mock_date,
    totalScore: Number(m.total_score),
    percentile: m.percentile !== null ? Number(m.percentile) : null,
    varc: Number(m.varc_score),
    dilr: Number(m.dilr_score),
    qa: Number(m.qa_score),
  }));

  const phaseOverviews = phases.map((p) =>
    getPhaseProgress(p, weeklyPlans, topics, settings.prep_start_date)
  );

  const motivation = getMotivationalInsight({
    daysLeft,
    overallCompletionPct: overallSyllabusPct,
    streak,
    totalMocks: mockMetrics.totalMocks,
    overdueMistakes: overdueMistakes.length,
    weeksDone: weeksCompleted,
  });

  return {
    daysLeft,
    currentWeekNumber,
    currentWeek,
    currentPhase,
    overallSyllabusPct,
    overallPrepPct,
    weeksCompleted,
    totalStudyHours,
    streak,
    daysStudiedThisMonth,
    currentWeekHours,
    quantStats,
    varcStats,
    dilrStats,
    mockMetrics,
    mockSeries,
    weeklyHoursSeries,
    confidenceDistribution: getConfidenceDistribution(topics),
    mistakeDistribution: getMistakeDistribution(mistakes),
    dueTodayOrOverdueMistakes,
    pendingRevisions,
    upcomingTests,
    phaseOverviews,
    motivation,
  };
}
