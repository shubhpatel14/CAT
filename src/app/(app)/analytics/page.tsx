"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { computeDashboardSummary } from "@/lib/calculations";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ConfidenceDistributionChart,
  MistakeDistributionChart,
  MockPercentileChart,
  MockScoreChart,
  SectionSyllabusChart,
  WeeklyStudyHoursChart,
} from "@/components/charts/dashboard-charts";

const PIE_COLORS = ["#6d28d9", "#f59e0b", "#10b981", "#0ea5e9", "#ec4899", "#64748b"];

export default function AnalyticsPage() {
  const { dataset, today } = useCommandCenter();

  const summary = useMemo(() => {
    if (!dataset) return null;
    return computeDashboardSummary(dataset, today);
  }, [dataset, today]);

  if (!dataset || !summary) return null;

  const hoursBreakdown = [
    {
      name: "Quant",
      hours: Number(
        dataset.dailyLogs
          .reduce((s, l) => s + Number(l.quant_hours || 0), 0)
          .toFixed(1)
      ),
    },
    {
      name: "VARC",
      hours: Number(
        dataset.dailyLogs
          .reduce((s, l) => s + Number(l.varc_hours || 0), 0)
          .toFixed(1)
      ),
    },
    {
      name: "DILR",
      hours: Number(
        dataset.dailyLogs
          .reduce((s, l) => s + Number(l.dilr_hours || 0), 0)
          .toFixed(1)
      ),
    },
    {
      name: "Reading",
      hours: Number(
        dataset.dailyLogs
          .reduce((s, l) => s + Number(l.reading_hours || 0), 0)
          .toFixed(1)
      ),
    },
    {
      name: "Revision",
      hours: Number(
        dataset.dailyLogs
          .reduce((s, l) => s + Number(l.revision_hours || 0), 0)
          .toFixed(1)
      ),
    },
    {
      name: "Mocks",
      hours: Number(
        dataset.dailyLogs
          .reduce((s, l) => s + Number(l.mock_hours || 0), 0)
          .toFixed(1)
      ),
    },
  ];

  const hasHours = hoursBreakdown.some((h) => h.hours > 0);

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

  const phaseChartData = summary.phaseOverviews.map((po) => ({
    phase: `P${po.phase.phase_number}`,
    progress: po.progressPct,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Preparation Analytics
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          All metrics computed live from your database records across Syllabus, Mocks, Mistakes, and Daily Logs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Study Hours Allocation</CardTitle>
            <CardDescription>
              Distribution of logged hours across Quant, VARC, DILR, Reading, Revision, and Mocks
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!hasHours ? (
              <div className="h-60 flex items-center justify-center text-xs text-muted-foreground">
                Log study sessions in Daily Study Log to visualize time allocation.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={hoursBreakdown.filter((h) => h.hours > 0)}
                      dataKey="hours"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label={(entry) => `${entry.name}: ${entry.value}h`}
                    >
                      {hoursBreakdown.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Phase-Wise Completion</CardTitle>
            <CardDescription>
              Activity-based completion across the 5 preparation phases
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={phaseChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="phase" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="progress" name="Progress %" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Section Mastery Stages</CardTitle>
            <CardDescription>Concept vs Practice vs PYQs vs Revision</CardDescription>
          </CardHeader>
          <CardContent>
            <SectionSyllabusChart data={sectionChartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly Study Consistency</CardTitle>
            <CardDescription>Logged hours vs weekly target minimum</CardDescription>
          </CardHeader>
          <CardContent>
            <WeeklyStudyHoursChart data={summary.weeklyHoursSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mock Score Trend</CardTitle>
            <CardDescription>Real mocks only</CardDescription>
          </CardHeader>
          <CardContent>
            <MockScoreChart data={summary.mockSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mock Percentile Trend</CardTitle>
            <CardDescription>Real mocks only</CardDescription>
          </CardHeader>
          <CardContent>
            <MockPercentileChart data={summary.mockSeries} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Topic Confidence Distribution</CardTitle>
            <CardDescription>Ratings 1–5 across all topics</CardDescription>
          </CardHeader>
          <CardContent>
            <ConfidenceDistributionChart data={summary.confidenceDistribution} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mistake Root-Cause Breakdown</CardTitle>
            <CardDescription>Top recurring error categories</CardDescription>
          </CardHeader>
          <CardContent>
            <MistakeDistributionChart data={summary.mistakeDistribution} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
