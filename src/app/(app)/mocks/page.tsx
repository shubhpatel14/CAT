"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Download,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { getMockMetrics, getRealMocks } from "@/lib/calculations";
import { exportRowsToCSV } from "@/lib/excel-io";
import { formatShortDate, todayISO } from "@/lib/utils";
import type { MockTest } from "@/types/cat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  MockPercentileChart,
  MockScoreChart,
} from "@/components/charts/dashboard-charts";
import { toast } from "sonner";

export default function MocksPage() {
  const { dataset, today, createMock, updateMock, deleteMock } = useCommandCenter();

  const [addOpen, setAddOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MockTest | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Add Mock form
  const [mockNumber, setMockNumber] = useState("1");
  const [mockDate, setMockDate] = useState(today);
  const [mockSeries, setMockSeries] = useState("");
  const [varcAtt, setVarcAtt] = useState("16");
  const [varcScore, setVarcScore] = useState("30");
  const [dilrAtt, setDilrAtt] = useState("10");
  const [dilrScore, setDilrScore] = useState("21");
  const [qaAtt, setQaAtt] = useState("14");
  const [qaScore, setQaScore] = useState("26");
  const [percentile, setPercentile] = useState("");
  const [analysisDone, setAnalysisDone] = useState(false);
  const [biggestLesson, setBiggestLesson] = useState("");

  const metrics = useMemo(() => {
    if (!dataset) return null;
    return getMockMetrics(dataset.mocks);
  }, [dataset]);

  const realMocks = useMemo(() => {
    if (!dataset) return [];
    return getRealMocks(dataset.mocks);
  }, [dataset]);

  if (!dataset || !metrics) return null;

  const allSorted = dataset.mocks
    .slice()
    .sort((a, b) => Number(a.is_example) - Number(b.is_example) || b.mock_number - a.mock_number);

  const chartSeries = realMocks.map((m) => ({
    name: `#${m.mock_number}`,
    label: m.mock_series,
    totalScore: Number(m.total_score),
    percentile: m.percentile !== null ? Number(m.percentile) : null,
    VARC: Number(m.varc_score),
    DILR: Number(m.dilr_score),
    QA: Number(m.qa_score),
  }));

  const mockA = dataset.mocks.find((m) => m.id === compareA) ?? realMocks[0] ?? null;
  const mockB =
    dataset.mocks.find((m) => m.id === compareB) ??
    realMocks[realMocks.length - 1] ??
    null;

  const liveTotalAtt =
    (Number(varcAtt) || 0) + (Number(dilrAtt) || 0) + (Number(qaAtt) || 0);
  const liveTotalScore =
    (Number(varcScore) || 0) + (Number(dilrScore) || 0) + (Number(qaScore) || 0);

  function openNewModal() {
    const nextNum =
      realMocks.length > 0
        ? Math.max(...realMocks.map((m) => m.mock_number)) + 1
        : 1;
    setMockNumber(String(nextNum));
    setMockDate(todayISO());
    setMockSeries("");
    setVarcAtt("0");
    setVarcScore("0");
    setDilrAtt("0");
    setDilrScore("0");
    setQaAtt("0");
    setQaScore("0");
    setPercentile("");
    setAnalysisDone(false);
    setBiggestLesson("");
    setAddOpen(true);
  }

  async function handleCreateMock(e: React.FormEvent) {
    e.preventDefault();
    if (!mockSeries.trim()) {
      toast.error("Please enter a mock series / name");
      return;
    }
    try {
      await createMock({
        mock_number: Number(mockNumber) || 1,
        mock_date: mockDate,
        mock_series: mockSeries.trim(),
        varc_attempts: Number(varcAtt) || 0,
        varc_score: Number(varcScore) || 0,
        dilr_attempts: Number(dilrAtt) || 0,
        dilr_score: Number(dilrScore) || 0,
        qa_attempts: Number(qaAtt) || 0,
        qa_score: Number(qaScore) || 0,
        percentile: percentile ? Number(percentile) : null,
        analysis_completed: analysisDone,
        biggest_lesson: biggestLesson.trim(),
        wrong_questions: "",
        skipped_questions: "",
        time_consuming_questions: "",
        section_performance_notes: "",
        time_management_issues: "",
        set_selection_mistakes: "",
        key_lessons: "",
        action_points: "",
        is_example: false,
      });
      setAddOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save mock");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Mock Test Tracker</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Scoring: +3 correct, −1 wrong MCQ, 0 wrong TITA. Workbook sample rows are marked &ldquo;Example&rdquo; and excluded from analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCompareOpen(true)}
            disabled={dataset.mocks.length < 2}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Compare 2 Mocks
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportRowsToCSV(
                "CAT_2027_Mock_Tracker.csv",
                [
                  "Mock #",
                  "Date",
                  "Series",
                  "VARC Att",
                  "VARC Score",
                  "DILR Att",
                  "DILR Score",
                  "QA Att",
                  "QA Score",
                  "Total Att",
                  "Total Score",
                  "Percentile",
                  "Analysis Done",
                  "Biggest Lesson",
                  "Is Example",
                ],
                allSorted.map((m) => [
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
                ])
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={openNewModal}>
            <Plus className="h-3.5 w-3.5" />
            Log Mock Test
          </Button>
        </div>
      </div>

      {/* 6 Analytics KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Total Mocks</p>
            <p className="text-2xl font-bold font-mono mt-1">{metrics.totalMocks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Average Score</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {metrics.avgScore ?? "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Highest Score</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {metrics.bestScore ?? "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Latest Score</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {metrics.latestScore ?? "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Avg Percentile</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {metrics.avgPercentile !== null ? `${metrics.avgPercentile}%` : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Best Percentile</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {metrics.bestPercentile !== null ? `${metrics.bestPercentile}%` : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Score Progression</CardTitle>
            <CardDescription>Total score over time</CardDescription>
          </CardHeader>
          <CardContent>
            <MockScoreChart data={chartSeries} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Percentile Progression</CardTitle>
            <CardDescription>Percentile trend over time</CardDescription>
          </CardHeader>
          <CardContent>
            <MockPercentileChart data={chartSeries} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Section-Wise Comparison</CardTitle>
            <CardDescription>VARC vs DILR vs QA scores</CardDescription>
          </CardHeader>
          <CardContent>
            {chartSeries.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-muted-foreground">
                Log real mocks to compare section scores.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="VARC" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="DILR" fill="#10b981" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="QA" fill="#6d28d9" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mocks Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 border-b border-border text-left">
              <tr>
                <th className="p-3 font-medium">#</th>
                <th className="p-3 font-medium">Date</th>
                <th className="p-3 font-medium">Mock Series / Name</th>
                <th className="p-3 font-medium text-right">VARC</th>
                <th className="p-3 font-medium text-right">DILR</th>
                <th className="p-3 font-medium text-right">QA</th>
                <th className="p-3 font-medium text-right">Total</th>
                <th className="p-3 font-medium text-right">%ile</th>
                <th className="p-3 font-medium text-center">Analysis</th>
                <th className="p-3 font-medium min-w-[200px]">Biggest Lesson</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {allSorted.map((m) => (
                <tr
                  key={m.id}
                  className={
                    m.is_example
                      ? "bg-amber-500/5 text-muted-foreground"
                      : "hover:bg-accent/40 transition-colors"
                  }
                >
                  <td className="p-3 font-mono font-semibold">#{m.mock_number}</td>
                  <td className="p-3 whitespace-nowrap">
                    {formatShortDate(m.mock_date)}
                  </td>
                  <td className="p-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>{m.mock_series}</span>
                      {m.is_example && (
                        <Badge variant="warning">Workbook Example</Badge>
                      )}
                    </div>
                  </td>
                  <td className="p-3 text-right font-mono">
                    {m.varc_score} <span className="text-muted-foreground">({m.varc_attempts})</span>
                  </td>
                  <td className="p-3 text-right font-mono">
                    {m.dilr_score} <span className="text-muted-foreground">({m.dilr_attempts})</span>
                  </td>
                  <td className="p-3 text-right font-mono">
                    {m.qa_score} <span className="text-muted-foreground">({m.qa_attempts})</span>
                  </td>
                  <td className="p-3 text-right font-mono font-bold text-foreground">
                    {m.total_score}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({m.total_attempts})
                    </span>
                  </td>
                  <td className="p-3 text-right font-mono">
                    {m.percentile !== null ? `${m.percentile}` : "—"}
                  </td>
                  <td className="p-3 text-center">
                    <Checkbox
                      checked={m.analysis_completed}
                      onCheckedChange={(v) =>
                        void updateMock(
                          m.id,
                          { analysis_completed: Boolean(v) },
                          true
                        )
                      }
                    />
                  </td>
                  <td className="p-3 max-w-xs truncate">{m.biggest_lesson || "—"}</td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1">
                    <Link href={`/mocks/${m.id}`}>
                      <Button variant="outline" size="sm" className="h-7 text-xs">
                        Analyze
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(m)}
                      aria-label={`Delete ${m.mock_series}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Mock Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Log Full Mock Test</DialogTitle>
            <DialogDescription>
              Total attempts and total score are computed automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateMock} className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <Label>Mock #</Label>
                <Input
                  type="number"
                  min="1"
                  value={mockNumber}
                  onChange={(e) => setMockNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={mockDate}
                  onChange={(e) => setMockDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Percentile</Label>
                <Input
                  type="number"
                  step="0.01"
                  max="100"
                  placeholder="e.g. 94.5"
                  value={percentile}
                  onChange={(e) => setPercentile(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Mock Series / Name</Label>
              <Input
                required
                placeholder="e.g. SIMCAT 2 / AIMCAT 2705 / DashCAT 1"
                value={mockSeries}
                onChange={(e) => setMockSeries(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-border p-3 bg-muted/20">
              <div className="space-y-1">
                <Label>VARC Attempts</Label>
                <Input
                  type="number"
                  value={varcAtt}
                  onChange={(e) => setVarcAtt(e.target.value)}
                />
                <Label className="pt-1 block">VARC Score</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={varcScore}
                  onChange={(e) => setVarcScore(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>DILR Attempts</Label>
                <Input
                  type="number"
                  value={dilrAtt}
                  onChange={(e) => setDilrAtt(e.target.value)}
                />
                <Label className="pt-1 block">DILR Score</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={dilrScore}
                  onChange={(e) => setDilrScore(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>QA Attempts</Label>
                <Input
                  type="number"
                  value={qaAtt}
                  onChange={(e) => setQaAtt(e.target.value)}
                />
                <Label className="pt-1 block">QA Score</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={qaScore}
                  onChange={(e) => setQaScore(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-primary/5 px-3 py-2 text-xs">
              <span>Auto-calculated Totals:</span>
              <span className="font-mono font-semibold">
                {liveTotalAtt} attempts · {liveTotalScore} marks
              </span>
            </div>

            <div className="space-y-1">
              <Label>Biggest lesson from this mock</Label>
              <Textarea
                value={biggestLesson}
                onChange={(e) => setBiggestLesson(e.target.value)}
                placeholder="Key takeaway..."
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                checked={analysisDone}
                onCheckedChange={(v) => setAnalysisDone(Boolean(v))}
                id="analysis-done"
              />
              <Label htmlFor="analysis-done">Analysis completed</Label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Mock Test</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Compare Two Mocks Dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Compare Two Mocks</DialogTitle>
            <DialogDescription>
              Side-by-side section attempts, scores, and percentile delta.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Mock A</Label>
              <Select
                value={mockA?.id ?? ""}
                onChange={(e) => setCompareA(e.target.value)}
              >
                {dataset.mocks.map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.mock_number} · {m.mock_series}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Mock B</Label>
              <Select
                value={mockB?.id ?? ""}
                onChange={(e) => setCompareB(e.target.value)}
              >
                {dataset.mocks.map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.mock_number} · {m.mock_series}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {mockA && mockB && (
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 border-b border-border text-left">
                  <tr>
                    <th className="p-2.5">Metric</th>
                    <th className="p-2.5 text-right">{mockA.mock_series}</th>
                    <th className="p-2.5 text-right">{mockB.mock_series}</th>
                    <th className="p-2.5 text-right">Delta (B − A)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono">
                  {[
                    ["Total Score", mockA.total_score, mockB.total_score],
                    ["Total Attempts", mockA.total_attempts, mockB.total_attempts],
                    ["Percentile", mockA.percentile ?? 0, mockB.percentile ?? 0],
                    ["VARC Score", mockA.varc_score, mockB.varc_score],
                    ["DILR Score", mockA.dilr_score, mockB.dilr_score],
                    ["QA Score", mockA.qa_score, mockB.qa_score],
                  ].map(([label, a, b]) => {
                    const diff = Number((Number(b) - Number(a)).toFixed(2));
                    return (
                      <tr key={String(label)}>
                        <td className="p-2.5 font-sans">{label}</td>
                        <td className="p-2.5 text-right">{a}</td>
                        <td className="p-2.5 text-right">{b}</td>
                        <td
                          className={`p-2.5 text-right font-semibold ${
                            diff > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : diff < 0
                              ? "text-red-600 dark:text-red-400"
                              : ""
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title={`Delete "${deleteTarget?.mock_series}"?`}
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteMock(deleteTarget.id);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
