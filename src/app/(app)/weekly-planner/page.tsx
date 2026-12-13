"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Filter,
  LayoutGrid,
  List,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import {
  getCurrentWeekNumber,
  getWeekDates,
  getWeekLoggedHours,
} from "@/lib/calculations";
import { exportRowsToCSV } from "@/lib/excel-io";
import { cn, formatMonthYear, formatShortDate } from "@/lib/utils";
import type { WeekStatus, WeeklyPlan } from "@/types/cat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

function WeeklyPlannerContent() {
  const { dataset, today, updateWeeklyPlan } = useCommandCenter();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(() => {
    const wkParam = searchParams.get("week");
    if (!wkParam || !dataset) return null;
    return (
      dataset.weeklyPlans.find((w) => w.week_number === Number(wkParam))?.id ??
      null
    );
  });

  const buildDraftForWeek = (w: WeeklyPlan) => {
    const logged = dataset
      ? getWeekLoggedHours(
          dataset.dailyLogs,
          dataset.settings.prep_start_date,
          w.week_number
        )
      : 0;
    const effectiveActual = w.actual_hours > 0 ? w.actual_hours : logged;
    return {
      status: w.status,
      actual_hours: String(effectiveActual),
      personal_notes: w.personal_notes,
      review_completed: w.review_completed,
      review_incomplete: w.review_incomplete,
      review_learned: w.review_learned,
      review_challenges: w.review_challenges,
      review_improvements: w.review_improvements,
    };
  };

  const [detailDraft, setDetailDraft] = useState<{
    status: WeekStatus;
    actual_hours: string;
    personal_notes: string;
    review_completed: string;
    review_incomplete: string;
    review_learned: string;
    review_challenges: string;
    review_improvements: string;
  } | null>(() => {
    if (!dataset) return null;
    const wkParam = searchParams.get("week");
    const target = wkParam
      ? dataset.weeklyPlans.find((w) => w.week_number === Number(wkParam))
      : null;
    return target ? buildDraftForWeek(target) : null;
  });

  const currentWeekNumber = useMemo(() => {
    if (!dataset) return 1;
    return getCurrentWeekNumber(dataset.settings.prep_start_date, today);
  }, [dataset, today]);

  const selectedWeek = useMemo(
    () =>
      dataset?.weeklyPlans.find((w) => w.id === selectedWeekId) ?? null,
    [dataset, selectedWeekId]
  );

  function openWeekDetail(w: WeeklyPlan) {
    setSelectedWeekId(w.id);
    setDetailDraft(buildDraftForWeek(w));
  }

  const filteredWeeks = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.weeklyPlans
      .slice()
      .sort((a, b) => a.week_number - b.week_number)
      .filter((w) => {
        if (phaseFilter !== "all" && String(w.phase_number) !== phaseFilter)
          return false;
        if (statusFilter !== "all" && w.status !== statusFilter) return false;
        if (q) {
          const hay =
            `week ${w.week_number} ${w.quant_syllabus} ${w.varc_assignment} ${w.dilr_assignment} ${w.tests_this_week} ${w.milestone_admin} ${w.personal_notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [dataset, phaseFilter, statusFilter, search]);

  if (!dataset) return null;

  const weeksCompleted = dataset.weeklyPlans.filter(
    (w) => w.status === "Completed"
  ).length;
  const inProgressCount = dataset.weeklyPlans.filter(
    (w) => w.status === "In Progress"
  ).length;

  function getActualHours(w: WeeklyPlan) {
    if (!dataset) return 0;
    const fromDaily = getWeekLoggedHours(
      dataset.dailyLogs,
      dataset.settings.prep_start_date,
      w.week_number
    );
    return w.actual_hours > 0 ? w.actual_hours : fromDaily;
  }

  function getWeekCompletionPct(w: WeeklyPlan) {
    if (w.status === "Completed") return 100;
    const actual = getActualHours(w);
    if (w.status === "In Progress") {
      return Math.min(
        90,
        Math.max(25, Math.round((actual / Math.max(1, w.target_hours_min)) * 100))
      );
    }
    return actual > 0
      ? Math.min(80, Math.round((actual / Math.max(1, w.target_hours_min)) * 100))
      : 0;
  }

  async function saveDetail(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWeek || !detailDraft) return;
    await updateWeeklyPlan(selectedWeek.id, {
      status: detailDraft.status,
      actual_hours: Number(detailDraft.actual_hours) || 0,
      personal_notes: detailDraft.personal_notes,
      review_completed: detailDraft.review_completed,
      review_incomplete: detailDraft.review_incomplete,
      review_learned: detailDraft.review_learned,
      review_challenges: detailDraft.review_challenges,
      review_improvements: detailDraft.review_improvements,
    });
    setSelectedWeekId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            52-Week Study Planner
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            All dates dynamically anchored to your start date (
            {formatShortDate(dataset.settings.prep_start_date)}). Buffer weeks
            (12, 19, 26) are preserved for catch-up.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportRowsToCSV(
                "CAT_2027_Weekly_Plan.csv",
                [
                  "Week",
                  "From",
                  "To",
                  "Phase",
                  "Quant",
                  "VARC",
                  "DILR",
                  "Tests",
                  "Milestone",
                  "Target Hrs",
                  "Actual Hrs",
                  "Status",
                  "Notes",
                ],
                dataset.weeklyPlans.map((w) => {
                  const d = getWeekDates(
                    dataset.settings.prep_start_date,
                    w.week_number
                  );
                  return [
                    w.week_number,
                    d.startDate,
                    d.endDate,
                    w.phase_name,
                    w.quant_syllabus,
                    w.varc_assignment,
                    w.dilr_assignment,
                    w.tests_this_week,
                    w.milestone_admin,
                    w.target_hours_label,
                    getActualHours(w),
                    w.status,
                    w.personal_notes,
                  ];
                })
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <div className="flex rounded-lg border border-border bg-card p-0.5">
            <Button
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setViewMode("table")}
            >
              <List className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={viewMode === "cards" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setViewMode("cards")}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Weeks Completed</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {weeksCompleted} / 52
            </p>
            <Progress value={(weeksCompleted / 52) * 100} className="mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Current Week</p>
            <p className="text-2xl font-bold font-mono mt-1">
              Week {currentWeekNumber}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {
                dataset.weeklyPlans.find(
                  (w) => w.week_number === currentWeekNumber
                )?.phase_name
              }
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">In Progress</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {inProgressCount}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Active weekly sprints
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Buffer Weeks</p>
            <p className="text-2xl font-bold font-mono mt-1">3</p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Weeks 12, 19, 26 (Catch-up)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search syllabus, topics, tests, or notes..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <Select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              className="w-48"
            >
              <option value="all">All 5 Phases</option>
              {dataset.phases.map((p) => (
                <option key={p.phase_number} value={String(p.phase_number)}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          >
            <option value="all">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </Select>
        </div>
      </div>

      {/* Table or Card View */}
      {viewMode === "table" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 border-b border-border text-left">
                <tr>
                  <th className="p-3 font-medium">Wk</th>
                  <th className="p-3 font-medium">Dates</th>
                  <th className="p-3 font-medium">Phase</th>
                  <th className="p-3 font-medium min-w-[220px]">Quant</th>
                  <th className="p-3 font-medium min-w-[180px]">VARC</th>
                  <th className="p-3 font-medium min-w-[180px]">DILR</th>
                  <th className="p-3 font-medium min-w-[140px]">Tests / Milestone</th>
                  <th className="p-3 font-medium">Hours</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredWeeks.map((w) => {
                  const dates = getWeekDates(
                    dataset.settings.prep_start_date,
                    w.week_number
                  );
                  const isCurrent = w.week_number === currentWeekNumber;
                  const actual = getActualHours(w);
                  const pct = getWeekCompletionPct(w);
                  return (
                    <tr
                      key={w.id}
                      className={cn(
                        "hover:bg-accent/40 transition-colors align-top",
                        isCurrent && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                        w.is_buffer && !isCurrent && "bg-amber-500/5"
                      )}
                    >
                      <td className="p-3 font-mono font-semibold whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>W{w.week_number}</span>
                          {isCurrent && <Badge>Current</Badge>}
                        </div>
                        {w.is_buffer && (
                          <Badge variant="warning" className="mt-1">
                            BUFFER
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap text-muted-foreground">
                        <div>
                          {formatShortDate(dates.startDate)} –{" "}
                          {formatShortDate(dates.endDate)}
                        </div>
                        <div className="text-[10px]">
                          {formatMonthYear(dates.startDate)}
                        </div>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <Badge variant="outline">{w.phase_name}</Badge>
                      </td>
                      <td className="p-3 leading-relaxed">{w.quant_syllabus}</td>
                      <td className="p-3 leading-relaxed text-muted-foreground">
                        {w.varc_assignment}
                      </td>
                      <td className="p-3 leading-relaxed text-muted-foreground">
                        {w.dilr_assignment}
                      </td>
                      <td className="p-3 space-y-1">
                        {w.tests_this_week && (
                          <p className="font-medium text-primary">
                            {w.tests_this_week}
                          </p>
                        )}
                        {w.milestone_admin && (
                          <p className="text-[11px] text-muted-foreground">
                            {w.milestone_admin}
                          </p>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap font-mono">
                        <div>
                          {actual.toFixed(1)} / {w.target_hours_label}h
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                          {pct}%
                        </div>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <Select
                          value={w.status}
                          onChange={(e) =>
                            void updateWeeklyPlan(w.id, {
                              status: e.target.value as WeekStatus,
                            })
                          }
                          className="h-8 text-xs w-32"
                        >
                          <option value="Not Started">Not Started</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </Select>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => openWeekDetail(w)}
                        >
                          Review & Notes
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredWeeks.map((w) => {
            const dates = getWeekDates(
              dataset.settings.prep_start_date,
              w.week_number
            );
            const isCurrent = w.week_number === currentWeekNumber;
            const actual = getActualHours(w);
            const pct = getWeekCompletionPct(w);
            return (
              <Card
                key={w.id}
                className={cn(
                  "flex flex-col justify-between",
                  isCurrent && "border-primary ring-1 ring-primary/30"
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-mono">
                        Week {w.week_number}
                      </CardTitle>
                      {isCurrent && <Badge>Current</Badge>}
                      {w.is_buffer && <Badge variant="warning">Buffer</Badge>}
                    </div>
                    <Badge variant="outline">{w.phase_name}</Badge>
                  </div>
                  <CardDescription>
                    {formatShortDate(dates.startDate)} –{" "}
                    {formatShortDate(dates.endDate)} · Target{" "}
                    {w.target_hours_label}h
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div>
                    <span className="font-semibold text-foreground">Quant: </span>
                    <span className="text-muted-foreground">{w.quant_syllabus}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">VARC: </span>
                    <span className="text-muted-foreground">{w.varc_assignment}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">DILR: </span>
                    <span className="text-muted-foreground">{w.dilr_assignment}</span>
                  </div>
                  {w.tests_this_week && (
                    <div className="rounded-md bg-primary/5 px-2.5 py-1.5 text-primary font-medium">
                      Test: {w.tests_this_week}
                    </div>
                  )}
                  <div className="space-y-1 pt-2 border-t border-border">
                    <div className="flex justify-between text-[11px]">
                      <span>Actual: {actual.toFixed(1)} hrs</span>
                      <span>{pct}%</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <Select
                      value={w.status}
                      onChange={(e) =>
                        void updateWeeklyPlan(w.id, {
                          status: e.target.value as WeekStatus,
                        })
                      }
                      className="h-8 text-xs flex-1"
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => setSelectedWeekId(w.id)}
                    >
                      Open Detail
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detailed Weekly View & Weekly Review Dialog */}
      <Dialog
        open={Boolean(selectedWeek && detailDraft)}
        onOpenChange={(open) => {
          if (!open) setSelectedWeekId(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          {selectedWeek && detailDraft && (
            <form onSubmit={saveDetail} className="space-y-5">
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-lg font-mono">
                    Week {selectedWeek.week_number} Detail & Weekly Review
                  </DialogTitle>
                  {selectedWeek.is_buffer && (
                    <Badge variant="warning">Buffer Catch-up Week</Badge>
                  )}
                </div>
                <DialogDescription>
                  {selectedWeek.phase_name} ·{" "}
                  {formatShortDate(
                    getWeekDates(
                      dataset.settings.prep_start_date,
                      selectedWeek.week_number
                    ).startDate
                  )}{" "}
                  –{" "}
                  {formatShortDate(
                    getWeekDates(
                      dataset.settings.prep_start_date,
                      selectedWeek.week_number
                    ).endDate
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Badge>Quant Objective</Badge>
                  <p className="leading-relaxed pt-1">
                    {selectedWeek.quant_syllabus}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Badge variant="warning">VARC Objective</Badge>
                  <p className="leading-relaxed pt-1">
                    {selectedWeek.varc_assignment}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <Badge variant="success">DILR Objective</Badge>
                  <p className="leading-relaxed pt-1">
                    {selectedWeek.dilr_assignment}
                  </p>
                </div>
              </div>

              {(selectedWeek.tests_this_week || selectedWeek.milestone_admin) && (
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1">
                  {selectedWeek.tests_this_week && (
                    <p>
                      <span className="font-semibold">Tests this week: </span>
                      {selectedWeek.tests_this_week}
                    </p>
                  )}
                  {selectedWeek.milestone_admin && (
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                      <span>Milestone: {selectedWeek.milestone_admin}</span>
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Week Status</Label>
                  <Select
                    value={detailDraft.status}
                    onChange={(e) =>
                      setDetailDraft({
                        ...detailDraft,
                        status: e.target.value as WeekStatus,
                      })
                    }
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>
                    Actual Hours Studied (Target: {selectedWeek.target_hours_label}h)
                  </Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    value={detailDraft.actual_hours}
                    onChange={(e) =>
                      setDetailDraft({
                        ...detailDraft,
                        actual_hours: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Completion %</Label>
                  <div className="h-9 flex items-center gap-2">
                    <Progress
                      value={
                        detailDraft.status === "Completed"
                          ? 100
                          : Math.min(
                              95,
                              Math.round(
                                ((Number(detailDraft.actual_hours) || 0) /
                                  Math.max(1, selectedWeek.target_hours_min)) *
                                  100
                              )
                            )
                      }
                    />
                    <span className="text-xs font-mono">
                      {detailDraft.status === "Completed"
                        ? "100%"
                        : `${Math.min(
                            95,
                            Math.round(
                              ((Number(detailDraft.actual_hours) || 0) /
                                Math.max(1, selectedWeek.target_hours_min)) *
                                100
                            )
                          )}%`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Personal Notes</Label>
                <Textarea
                  placeholder="Notes for this week..."
                  value={detailDraft.personal_notes}
                  onChange={(e) =>
                    setDetailDraft({
                      ...detailDraft,
                      personal_notes: e.target.value,
                    })
                  }
                />
              </div>

              <div className="border-t border-border pt-4 space-y-3">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Sunday Weekly Review
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>What I completed</Label>
                    <Textarea
                      value={detailDraft.review_completed}
                      onChange={(e) =>
                        setDetailDraft({
                          ...detailDraft,
                          review_completed: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>What I couldn&apos;t complete</Label>
                    <Textarea
                      value={detailDraft.review_incomplete}
                      onChange={(e) =>
                        setDetailDraft({
                          ...detailDraft,
                          review_incomplete: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>What I learned</Label>
                    <Textarea
                      value={detailDraft.review_learned}
                      onChange={(e) =>
                        setDetailDraft({
                          ...detailDraft,
                          review_learned: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>My biggest challenges</Label>
                    <Textarea
                      value={detailDraft.review_challenges}
                      onChange={(e) =>
                        setDetailDraft({
                          ...detailDraft,
                          review_challenges: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Improvements for next week</Label>
                  <Textarea
                    value={detailDraft.review_improvements}
                    onChange={(e) =>
                      setDetailDraft({
                        ...detailDraft,
                        review_improvements: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedWeekId(null)}
                >
                  Close
                </Button>
                <Button type="submit">Save Week & Review</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function WeeklyPlannerPage() {
  return (
    <Suspense fallback={<div className="text-xs text-muted-foreground">Loading weekly planner...</div>}>
      <WeeklyPlannerContent />
    </Suspense>
  );
}
