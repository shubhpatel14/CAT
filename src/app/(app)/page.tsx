"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import {
  computeDashboardSummary,
  getWeekDates,
} from "@/lib/calculations";
import { formatFullDate, formatShortDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  ConfidenceDistributionChart,
  MistakeDistributionChart,
  MockPercentileChart,
  MockScoreChart,
  OverallProgressChart,
  SectionSyllabusChart,
  WeeklyStudyHoursChart,
} from "@/components/charts/dashboard-charts";

export default function DashboardPage() {
  const { dataset, today, updateMistake } = useCommandCenter();

  const summary = useMemo(() => {
    if (!dataset) return null;
    return computeDashboardSummary(dataset, today);
  }, [dataset, today]);

  if (!dataset || !summary) return null;

  const { settings, topics } = dataset;
  const weekDates = getWeekDates(
    settings.prep_start_date,
    summary.currentWeekNumber
  );

  const stageBreakdown = [
    {
      stage: "Concept",
      pct: topics.length
        ? Math.round(
            (topics.filter((t) => t.concept_completed).length / topics.length) *
              100
          )
        : 0,
    },
    {
      stage: "Practice",
      pct: topics.length
        ? Math.round(
            (topics.filter((t) => t.practice_completed).length /
              topics.length) *
              100
          )
        : 0,
    },
    {
      stage: "PYQs",
      pct: topics.length
        ? Math.round(
            (topics.filter((t) => t.pyqs_completed).length / topics.length) *
              100
          )
        : 0,
    },
    {
      stage: "Revision 1",
      pct: topics.length
        ? Math.round(
            (topics.filter((t) => t.revision_1_completed).length /
              topics.length) *
              100
          )
        : 0,
    },
    {
      stage: "Revision 2",
      pct: topics.length
        ? Math.round(
            (topics.filter((t) => t.revision_2_completed).length /
              topics.length) *
              100
          )
        : 0,
    },
    {
      stage: "Weeks Done",
      pct: Math.round((summary.weeksCompleted / 52) * 100),
    },
  ];

  const sectionChartData = [
    summary.quantStats,
    summary.varcStats,
    summary.dilrStats,
  ].map((s) => ({
    section: s.section,
    Concept: s.total ? Math.round((s.conceptDone / s.total) * 100) : 0,
    Practice: s.total ? Math.round((s.practiceDone / s.total) * 100) : 0,
    PYQs: s.total ? Math.round((s.pyqsDone / s.total) * 100) : 0,
    Revision: s.total ? Math.round((s.rev1Done / s.total) * 100) : 0,
  }));

  return (
    <div className="space-y-6">
      {/* Top Status Strip */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">
                CAT 2027 COMMAND CENTER
              </h1>
              <Badge>{summary.currentPhase?.name}</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Prepare Smart. Track Everything. Crack CAT.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-wrap items-center gap-3 sm:gap-5">
            <div>
              <p className="text-[11px] text-muted-foreground">CAT 2027 Countdown</p>
              <p className="text-base font-semibold font-mono">
                {summary.daysLeft} days
              </p>
              <p className="text-[10px] text-muted-foreground">
                Target {formatFullDate(settings.exam_date)}
              </p>
            </div>
            <div className="border-l border-border pl-3 sm:pl-4">
              <p className="text-[11px] text-muted-foreground">Prep Start</p>
              <p className="text-sm font-medium">
                {formatFullDate(settings.prep_start_date)}
              </p>
              <p className="text-[10px] text-muted-foreground">
                Week {summary.currentWeekNumber} of 52
              </p>
            </div>
            <div className="border-l border-border pl-3 sm:pl-4">
              <p className="text-[11px] text-muted-foreground">Syllabus Mastery</p>
              <p className="text-base font-semibold font-mono">
                {summary.overallSyllabusPct}%
              </p>
              <p className="text-[10px] text-muted-foreground">
                {summary.weeksCompleted}/52 weeks done
              </p>
            </div>
            <div className="border-l border-border pl-3 sm:pl-4">
              <p className="text-[11px] text-muted-foreground">Study Rhythm</p>
              <p className="text-sm font-semibold flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                {summary.streak}d streak · {summary.totalStudyHours}h
              </p>
              <p className="text-[10px] text-muted-foreground">
                {summary.daysStudiedThisMonth} days studied this month
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Motivational Banner */}
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-xs">
          <Sparkles className="h-4 w-4 shrink-0 text-primary mt-0.5" />
          <p className="text-foreground/90 leading-relaxed">
            {summary.motivation}
          </p>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Overall Prep Progress
            </CardTitle>
            <Gauge className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold font-mono">
              {summary.overallPrepPct}%
            </div>
            <Progress value={summary.overallPrepPct} />
            <p className="text-[11px] text-muted-foreground">
              Syllabus {summary.overallSyllabusPct}% · Weeks {summary.weeksCompleted}/52
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Quantitative Aptitude
            </CardTitle>
            <BookCheck className="h-4 w-4 text-sky-500" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold font-mono">
              {summary.quantStats.completionPct}%
            </div>
            <Progress value={summary.quantStats.completionPct} />
            <p className="text-[11px] text-muted-foreground">
              {summary.quantStats.fullyCompleted}/{summary.quantStats.total} fully mastered ·{" "}
              {summary.quantStats.conceptDone} concepts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              VARC Completion
            </CardTitle>
            <BookCheck className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold font-mono">
              {summary.varcStats.completionPct}%
            </div>
            <Progress value={summary.varcStats.completionPct} />
            <p className="text-[11px] text-muted-foreground">
              {summary.varcStats.fullyCompleted}/{summary.varcStats.total} fully mastered ·{" "}
              {summary.varcStats.pyqsDone} PYQs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              DILR Completion
            </CardTitle>
            <BookCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-bold font-mono">
              {summary.dilrStats.completionPct}%
            </div>
            <Progress value={summary.dilrStats.completionPct} />
            <p className="text-[11px] text-muted-foreground">
              {summary.dilrStats.fullyCompleted}/{summary.dilrStats.total} fully mastered ·{" "}
              {summary.dilrStats.pyqsDone} PYQs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Mocks Attempted
            </CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {summary.mockMetrics.totalMocks}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Excludes sample workbook entries
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Average Mock Score
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {summary.mockMetrics.avgScore ?? "—"}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Latest: {summary.mockMetrics.latestScore ?? "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Best Mock Score
            </CardTitle>
            <Award className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {summary.mockMetrics.bestScore ?? "—"}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Best %ile: {summary.mockMetrics.bestPercentile ?? "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Average Percentile
            </CardTitle>
            <Target className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono">
              {summary.mockMetrics.avgPercentile !== null
                ? `${summary.mockMetrics.avgPercentile}%ile`
                : "—"}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Target: {settings.target_percentile}%ile
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Focus + Weekly Performance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Today&apos;s Focus</CardTitle>
              <CardDescription>
                Week {summary.currentWeekNumber} ({formatShortDate(weekDates.startDate)} –{" "}
                {formatShortDate(weekDates.endDate)})
              </CardDescription>
            </div>
            <Link href={`/weekly-planner?week=${summary.currentWeekNumber}`}>
              <Button variant="outline" size="sm" className="text-xs">
                Open Week {summary.currentWeekNumber}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-border p-3 bg-muted/20">
              <Badge variant="default" className="mb-2">
                Quant Focus
              </Badge>
              <p className="text-xs leading-relaxed">
                {summary.currentWeek?.quant_syllabus || "No Quant topic assigned"}
              </p>
            </div>
            <div className="rounded-lg border border-border p-3 bg-muted/20">
              <Badge variant="warning" className="mb-2">
                VARC Task
              </Badge>
              <p className="text-xs leading-relaxed">
                {summary.currentWeek?.varc_assignment || "No VARC task assigned"}
              </p>
            </div>
            <div className="rounded-lg border border-border p-3 bg-muted/20">
              <Badge variant="success" className="mb-2">
                DILR Task
              </Badge>
              <p className="text-xs leading-relaxed">
                {summary.currentWeek?.dilr_assignment || "No DILR task assigned"}
              </p>
            </div>

            {/* Pending Revisions & Upcoming Tests */}
            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg border border-border p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium flex items-center gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5 text-primary" />
                    Pending Revisions
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {summary.pendingRevisions.length} topics need Rev 1, Rev 2, or confidence boost
                  </p>
                </div>
                <Link href="/revision">
                  <Button size="sm" variant="ghost" className="text-xs">
                    Review
                  </Button>
                </Link>
              </div>
              <div className="rounded-lg border border-border p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-sky-500" />
                    Upcoming Tests
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {summary.upcomingTests[0]
                      ? `${formatShortDate(summary.upcomingTests[0].event_date)}: ${summary.upcomingTests[0].title}`
                      : summary.currentWeek?.tests_this_week || "No scheduled tests"}
                  </p>
                </div>
                <Link href="/calendar">
                  <Button size="sm" variant="ghost" className="text-xs">
                    Calendar
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Performance Summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Weekly Summary</CardTitle>
            <CardDescription>
              Week {summary.currentWeekNumber} execution vs plan
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Hours logged this week</span>
                <span className="font-mono font-medium">
                  {summary.currentWeekHours.toFixed(1)} /{" "}
                  {summary.currentWeek?.target_hours_label || "12"} hrs
                </span>
              </div>
              <Progress
                value={
                  summary.currentWeek?.target_hours_min
                    ? Math.min(
                        100,
                        (summary.currentWeekHours /
                          summary.currentWeek.target_hours_min) *
                          100
                      )
                    : 0
                }
              />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-border">
                <span className="text-muted-foreground">Week status</span>
                <Badge
                  variant={
                    summary.currentWeek?.status === "Completed"
                      ? "success"
                      : summary.currentWeek?.status === "In Progress"
                      ? "default"
                      : "outline"
                  }
                >
                  {summary.currentWeek?.status || "Not Started"}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border">
                <span className="text-muted-foreground">This week&apos;s test</span>
                <span className="font-medium truncate max-w-[160px]">
                  {summary.currentWeek?.tests_this_week || "None"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-muted-foreground">Overdue mistakes</span>
                <Badge
                  variant={
                    summary.dueTodayOrOverdueMistakes.length > 0
                      ? "destructive"
                      : "success"
                  }
                >
                  {summary.dueTodayOrOverdueMistakes.length} due
                </Badge>
              </div>
            </div>

            <Link href="/daily-log" className="block">
              <Button className="w-full" size="sm">
                <Clock className="h-3.5 w-3.5" />
                Log Today&apos;s Study Hours
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Mistakes to Revise Today */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Mistakes to Revise Today
            </CardTitle>
            <CardDescription>
              Questions whose 7-day revisit date has arrived or passed
            </CardDescription>
          </div>
          <Link href="/mistakes">
            <Button variant="outline" size="sm" className="text-xs">
              Open Mistake Log
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {summary.dueTodayOrOverdueMistakes.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Zero overdue mistakes right now. Every logged error is either resolved or scheduled ahead.
            </div>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {summary.dueTodayOrOverdueMistakes.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{m.section}</Badge>
                      <span className="text-sm font-medium">{m.topic}</span>
                      <Badge variant="destructive">{m.mistake_type}</Badge>
                      <span className="text-[11px] text-muted-foreground">
                        Due {formatShortDate(m.revisit_date)} · {m.source} {m.question_ref}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      Rule: {m.rule_for_next_time || m.what_went_wrong}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 text-xs"
                    onClick={() =>
                      void updateMistake(m.id, {
                        resolved: true,
                        reattempt_count: (m.reattempt_count || 0) + 1,
                      })
                    }
                  >
                    Mark Re-solved
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 7 Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Overall Preparation Progress</CardTitle>
            <CardDescription>
              Stage-by-stage completion across all 53 topics & 52 weeks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OverallProgressChart data={stageBreakdown} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Section-Wise Syllabus Completion</CardTitle>
            <CardDescription>
              Concept, Practice, PYQs, and Revision tracked independently
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SectionSyllabusChart data={sectionChartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly Study Hours</CardTitle>
            <CardDescription>
              Logged study hours vs weekly minimum targets
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WeeklyStudyHoursChart data={summary.weeklyHoursSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Topic Confidence Distribution</CardTitle>
            <CardDescription>
              Confidence 1–2 topics are flagged for priority revision
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConfidenceDistributionChart data={summary.confidenceDistribution} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mock Score Progression</CardTitle>
            <CardDescription>
              Real full-length mocks (example rows excluded)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MockScoreChart data={summary.mockSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mock Percentile Progression</CardTitle>
            <CardDescription>
              Percentile trend across logged mocks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MockPercentileChart data={summary.mockSeries} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Mistake Category Distribution</CardTitle>
            <CardDescription>
              Your highest count identifies your #1 percentile leak to fix
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MistakeDistributionChart data={summary.mistakeDistribution} />
          </CardContent>
        </Card>
      </div>

      {/* 5 CAT Preparation Phases Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">CAT Preparation Phases Overview</CardTitle>
          <CardDescription>
            Phase progress is computed strictly from completed weeks and topic mastery, never the passage of time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {summary.phaseOverviews.map((po) => (
              <div
                key={po.phase.id}
                className="rounded-xl border border-border p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{po.phase.name}</span>
                    <Badge variant="outline">
                      W{po.phase.start_week}
                      {po.phase.end_week !== po.phase.start_week
                        ? `–${po.phase.end_week}`
                        : ""}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {formatShortDate(po.startDate)} – {formatShortDate(po.endDate)} ·{" "}
                    {po.phase.hours_per_week} hrs/wk
                  </p>
                  <p className="text-xs text-foreground/80 leading-snug">
                    {po.phase.description}
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Activity progress</span>
                    <span className="font-mono font-semibold">{po.progressPct}%</span>
                  </div>
                  <Progress value={po.progressPct} />
                  <div className="text-[11px] text-muted-foreground space-y-0.5">
                    <div>
                      Weeks: {po.completedWeeks}/{po.totalWeeks} done
                    </div>
                    <div>
                      Topics: {po.topicsCompletedCount}/{po.topicsCount} mastered
                    </div>
                    <div>
                      Milestones: {po.completedMilestones}/{po.plannedMilestones}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
