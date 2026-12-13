"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  Edit3,
  Plus,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { getMistakeDistribution, getRealMistakes } from "@/lib/calculations";
import { exportRowsToCSV } from "@/lib/excel-io";
import { addDaysISO, cn, formatShortDate, todayISO } from "@/lib/utils";
import { MISTAKE_CATEGORIES } from "@/lib/workbook-data";
import type {
  MistakeCategory,
  MistakeItem,
  MistakeSectionType,
} from "@/types/cat";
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
import { MistakeDistributionChart } from "@/components/charts/dashboard-charts";
import { toast } from "sonner";

function MistakeLogContent() {
  const { dataset, today, createMistake, updateMistake, deleteMistake } =
    useCommandCenter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(
    () => searchParams.get("search") || ""
  );
  const [sectionFilter, setSectionFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MistakeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MistakeItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [mistakeDate, setMistakeDate] = useState(today);
  const [revisitDate, setRevisitDate] = useState(addDaysISO(today, 7));
  const [revisitManuallyEdited, setRevisitManuallyEdited] = useState(false);
  const [source, setSource] = useState("Mock");
  const [section, setSection] = useState<MistakeSectionType>("QA");
  const [topic, setTopic] = useState("");
  const [questionRef, setQuestionRef] = useState("");
  const [mistakeType, setMistakeType] =
    useState<MistakeCategory>("Concept gap");
  const [whatWrong, setWhatWrong] = useState("");
  const [ruleNext, setRuleNext] = useState("");
  const [repeatCount, setRepeatCount] = useState("1");

  const filtered = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.mistakes.filter((m) => {
      if (sectionFilter !== "All" && m.section !== sectionFilter) return false;
      if (typeFilter !== "All" && m.mistake_type !== typeFilter) return false;
      if (statusFilter === "Unresolved" && m.resolved) return false;
      if (statusFilter === "Resolved" && !m.resolved) return false;
      if (
        statusFilter === "Overdue" &&
        (m.resolved || m.revisit_date > today || m.is_example)
      )
        return false;
      if (q) {
        const hay = `${m.topic} ${m.source} ${m.question_ref} ${m.what_went_wrong} ${m.rule_for_next_time}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dataset, search, sectionFilter, typeFilter, statusFilter, today]);

  if (!dataset) return null;

  const realMistakes = getRealMistakes(dataset.mistakes);
  const distribution = getMistakeDistribution(dataset.mistakes);
  const topLeak = distribution
    .slice()
    .sort((a, b) => b.count - a.count)[0];
  const overdueCount = realMistakes.filter(
    (m) => !m.resolved && m.revisit_date <= today
  ).length;
  const unresolvedCount = realMistakes.filter((m) => !m.resolved).length;

  function openCreate() {
    const d = todayISO();
    setEditing(null);
    setMistakeDate(d);
    setRevisitDate(addDaysISO(d, 7));
    setRevisitManuallyEdited(false);
    setSource("PYQ");
    setSection("QA");
    setTopic("");
    setQuestionRef("");
    setMistakeType("Concept gap");
    setWhatWrong("");
    setRuleNext("");
    setRepeatCount("1");
    setModalOpen(true);
  }

  function openEdit(m: MistakeItem) {
    setEditing(m);
    setMistakeDate(m.mistake_date);
    setRevisitDate(m.revisit_date);
    setRevisitManuallyEdited(true);
    setSource(m.source);
    setSection(m.section);
    setTopic(m.topic);
    setQuestionRef(m.question_ref);
    setMistakeType(m.mistake_type);
    setWhatWrong(m.what_went_wrong);
    setRuleNext(m.rule_for_next_time);
    setRepeatCount(String(m.repeat_count || 1));
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim()) {
      toast.error("Topic is required");
      return;
    }
    if (editing) {
      await updateMistake(editing.id, {
        mistake_date: mistakeDate,
        revisit_date: revisitDate,
        source: source.trim(),
        section,
        topic: topic.trim(),
        question_ref: questionRef.trim(),
        mistake_type: mistakeType,
        what_went_wrong: whatWrong.trim(),
        rule_for_next_time: ruleNext.trim(),
        repeat_count: Math.max(1, Number(repeatCount) || 1),
      });
    } else {
      await createMistake({
        mistake_date: mistakeDate,
        revisit_date: revisitDate,
        source: source.trim() || "Practice",
        section,
        topic: topic.trim(),
        question_ref: questionRef.trim(),
        mistake_type: mistakeType,
        what_went_wrong: whatWrong.trim(),
        rule_for_next_time: ruleNext.trim(),
        resolved: false,
        repeat_count: Math.max(1, Number(repeatCount) || 1),
        reattempt_count: 0,
        is_example: false,
        mock_test_id: null,
      });
    }
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Mistake Log</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Every wrong, skipped, or time-consuming question. Revisit is automatically scheduled +7 days unless edited manually.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportRowsToCSV(
                "CAT_2027_Mistake_Log.csv",
                [
                  "Date",
                  "Source",
                  "Section",
                  "Topic",
                  "Ref",
                  "Mistake Type",
                  "What Went Wrong",
                  "Rule",
                  "Revisit On",
                  "Resolved",
                  "Repeats",
                ],
                dataset.mistakes.map((m) => [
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
                  m.repeat_count,
                ])
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            Add Mistake
          </Button>
        </div>
      </div>

      {/* Analytics + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="space-y-3">
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Real Mistakes Logged</p>
              <p className="text-2xl font-bold font-mono mt-1">
                {realMistakes.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {unresolvedCount} unresolved · {overdueCount} overdue revisit
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">#1 Mistake Pattern</p>
              <p className="text-lg font-bold mt-1">
                {topLeak && topLeak.count > 0 ? topLeak.category : "No real mistakes yet"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {topLeak && topLeak.count > 0
                  ? `${topLeak.count} occurrences — prioritize fixing this pattern`
                  : "Sample row is excluded from your analytics"}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle>Mistake Frequency by Category</CardTitle>
            <CardDescription>
              Preserves all 7 categories from your CAT 2027 workbook
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MistakeDistributionChart data={distribution} />
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by topic, source, or error description..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="w-32"
          >
            <option value="All">All Sections</option>
            <option value="QA">QA</option>
            <option value="VARC">VARC</option>
            <option value="DILR">DILR</option>
          </Select>

          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-44"
          >
            <option value="All">All Mistake Types</option>
            {MISTAKE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          >
            <option value="All">All Status</option>
            <option value="Unresolved">Unresolved</option>
            <option value="Overdue">Overdue Revisits</option>
            <option value="Resolved">Re-solved</option>
          </Select>
        </div>
      </div>

      {/* Mistakes Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 border-b border-border text-left">
              <tr>
                <th className="p-3 font-medium">Date</th>
                <th className="p-3 font-medium">Source / Ref</th>
                <th className="p-3 font-medium">Section / Topic</th>
                <th className="p-3 font-medium">Mistake Type</th>
                <th className="p-3 font-medium min-w-[190px]">What Went Wrong</th>
                <th className="p-3 font-medium min-w-[190px]">Rule for Next Time</th>
                <th className="p-3 font-medium">Revisit On</th>
                <th className="p-3 font-medium text-center">Repeats</th>
                <th className="p-3 font-medium text-center">Re-solved</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((m) => {
                const isOverdue = !m.resolved && m.revisit_date <= today && !m.is_example;
                return (
                  <tr
                    key={m.id}
                    className={cn(
                      "hover:bg-accent/40 transition-colors align-top",
                      m.is_example && "bg-amber-500/5 text-muted-foreground",
                      isOverdue && "bg-red-500/5"
                    )}
                  >
                    <td className="p-3 whitespace-nowrap">
                      {formatShortDate(m.mistake_date)}
                    </td>
                    <td className="p-3">
                      <div className="font-medium flex items-center gap-1.5">
                        <span>{m.source}</span>
                        {m.is_example && <Badge variant="warning">Example</Badge>}
                      </div>
                      {m.question_ref && (
                        <div className="text-[11px] text-muted-foreground">
                          {m.question_ref}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <Badge variant="outline">{m.section}</Badge>
                      <div className="font-medium mt-1">{m.topic}</div>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <Badge variant="destructive">{m.mistake_type}</Badge>
                    </td>
                    <td className="p-3 leading-relaxed">{m.what_went_wrong}</td>
                    <td className="p-3 leading-relaxed text-muted-foreground">
                      {m.rule_for_next_time}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span
                        className={cn(
                          "font-mono",
                          isOverdue && "font-semibold text-red-600 dark:text-red-400"
                        )}
                      >
                        {formatShortDate(m.revisit_date)}
                      </span>
                      {isOverdue && (
                        <div className="text-[10px] text-red-500 font-medium">
                          Due now
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px] font-mono"
                        title="Increment repeated mistake count"
                        onClick={() =>
                          void updateMistake(m.id, {
                            repeat_count: (m.repeat_count || 1) + 1,
                          })
                        }
                      >
                        <Repeat className="h-3 w-3 mr-1" />
                        {m.repeat_count || 1}x
                      </Button>
                    </td>
                    <td className="p-3 text-center">
                      <Checkbox
                        checked={m.resolved}
                        onCheckedChange={(v) =>
                          void updateMistake(
                            m.id,
                            {
                              resolved: Boolean(v),
                              reattempt_count: v
                                ? (m.reattempt_count || 0) + 1
                                : m.reattempt_count,
                            },
                            true
                          )
                        }
                      />
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEdit(m)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleteTarget(m)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-muted-foreground">
                    No mistakes match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create / Edit Mistake Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Mistake Entry" : "Log New Mistake"}
            </DialogTitle>
            <DialogDescription>
              Revisit date defaults to 7 days after the mistake date.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={mistakeDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMistakeDate(val);
                    if (!revisitManuallyEdited && val) {
                      setRevisitDate(addDaysISO(val, 7));
                    }
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label>Revisit Date</Label>
                <Input
                  type="date"
                  value={revisitDate}
                  onChange={(e) => {
                    setRevisitDate(e.target.value);
                    setRevisitManuallyEdited(true);
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Source</Label>
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Mock / PYQ / Book"
                />
              </div>
              <div className="space-y-1">
                <Label>Section</Label>
                <Select
                  value={section}
                  onChange={(e) =>
                    setSection(e.target.value as MistakeSectionType)
                  }
                >
                  <option value="QA">QA</option>
                  <option value="VARC">VARC</option>
                  <option value="DILR">DILR</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Repeats</Label>
                <Input
                  type="number"
                  min="1"
                  value={repeatCount}
                  onChange={(e) => setRepeatCount(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Topic</Label>
                <Input
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Remainders"
                />
              </div>
              <div className="space-y-1">
                <Label>Question Ref</Label>
                <Input
                  value={questionRef}
                  onChange={(e) => setQuestionRef(e.target.value)}
                  placeholder="e.g. Q 18"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Mistake Type</Label>
              <Select
                value={mistakeType}
                onChange={(e) =>
                  setMistakeType(e.target.value as MistakeCategory)
                }
              >
                {MISTAKE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Label>What went wrong?</Label>
              <Textarea
                value={whatWrong}
                onChange={(e) => setWhatWrong(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label>Rule or learning for next time</Label>
              <Textarea
                value={ruleNext}
                onChange={(e) => setRuleNext(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save Changes" : "Add Mistake"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title={`Delete mistake "${deleteTarget?.topic}"?`}
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteMistake(deleteTarget.id);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}

export default function MistakeLogPage() {
  return (
    <Suspense fallback={<div className="text-xs text-muted-foreground">Loading mistake log...</div>}>
      <MistakeLogContent />
    </Suspense>
  );
}
