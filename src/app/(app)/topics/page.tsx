"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Download,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import {
  getSectionStats,
  isTopicFullyCompleted,
} from "@/lib/calculations";
import { exportRowsToCSV } from "@/lib/excel-io";
import { cn } from "@/lib/utils";
import type { SectionType, TopicItem } from "@/types/cat";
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
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { toast } from "sonner";

const CONFIDENCE_LABELS: Record<number, string> = {
  1: "1 · Completely unclear",
  2: "2 · Weak understanding",
  3: "3 · Average understanding",
  4: "4 · Good understanding",
  5: "5 · Can solve & explain independently",
};

function TopicTrackerContent() {
  const { dataset, updateTopic, createTopic, deleteTopic } = useCommandCenter();
  const searchParams = useSearchParams();

  const [sectionFilter, setSectionFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>(
    () => searchParams.get("filter") || "All"
  );
  const [search, setSearch] = useState(
    () => searchParams.get("search") || ""
  );

  const [addOpen, setAddOpen] = useState(false);
  const [newSection, setNewSection] = useState<SectionType>("Quant");
  const [newArea, setNewArea] = useState("Arithmetic");
  const [newTopic, setNewTopic] = useState("");
  const [newSubtopics, setNewSubtopics] = useState("");
  const [newPlanWeek, setNewPlanWeek] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<TopicItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredTopics = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.topics
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .filter((t) => {
        if (sectionFilter !== "All" && t.section !== sectionFilter) return false;
        if (statusFilter === "Completed" && !isTopicFullyCompleted(t))
          return false;
        if (statusFilter === "Pending" && isTopicFullyCompleted(t))
          return false;
        if (
          statusFilter === "LowConfidence" &&
          !(t.confidence !== null && t.confidence <= 2)
        )
          return false;
        if (
          statusFilter === "RevisionPending" &&
          !(!t.revision_1_completed || !t.revision_2_completed)
        )
          return false;
        if (q) {
          const hay = `${t.section} ${t.area} ${t.topic} ${t.subtopics} ${t.personal_notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [dataset, sectionFilter, statusFilter, search]);

  if (!dataset) return null;

  const sectionSummaries = (["Quant", "VARC", "DILR"] as SectionType[]).map(
    (sec) => getSectionStats(dataset.topics, sec)
  );
  const weakTopics = dataset.topics.filter(
    (t) => t.confidence !== null && t.confidence <= 2
  );

  async function handleCreateTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!newTopic.trim()) {
      toast.error("Topic name is required");
      return;
    }
    try {
      const parsedStart = parseInt(newPlanWeek, 10);
      await createTopic({
        section: newSection,
        area: newArea.trim() || "General",
        topic: newTopic.trim(),
        subtopics: newSubtopics.trim(),
        planned_week: newPlanWeek.trim(),
        planned_week_start: Number.isFinite(parsedStart) ? parsedStart : null,
        planned_week_end: Number.isFinite(parsedStart) ? parsedStart : null,
        sort_order: dataset ? dataset.topics.length + 1 : 99,
        concept_completed: false,
        practice_completed: false,
        pyqs_completed: false,
        confidence: null,
        revision_1_completed: false,
        revision_2_completed: false,
        revision_1_due_date: null,
        revision_2_due_date: null,
        personal_notes: "",
      });
      setNewTopic("");
      setNewSubtopics("");
      setAddOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add topic");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Topic Tracker</h1>
          <p className="text-xs text-muted-foreground mt-1">
            A topic is fully mastered only after Concept, Practice, PYQs, and Revision 1 are all checked. Confidence ≤ 2 highlights weak topics automatically.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportRowsToCSV(
                "CAT_2027_Topic_Tracker.csv",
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
                  "Rev 1",
                  "Rev 2",
                  "Notes",
                ],
                dataset.topics.map((t) => [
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
                ])
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Topic
          </Button>
        </div>
      </div>

      {/* Section Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sectionSummaries.map((s) => (
          <Card key={s.section}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">{s.section}</CardTitle>
                <Badge variant="outline">{s.total} topics</Badge>
              </div>
              <CardDescription>
                Avg Confidence: {s.avgConfidence ?? "–"} · Weak (≤2): {s.weakCount}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span>Stage mastery</span>
                <span className="font-mono font-semibold">{s.completionPct}%</span>
              </div>
              <Progress value={s.completionPct} />
              <div className="grid grid-cols-4 gap-1 text-[11px] text-muted-foreground pt-1">
                <div>Concept: {s.conceptDone}/{s.total}</div>
                <div>Practice: {s.practiceDone}/{s.total}</div>
                <div>PYQs: {s.pyqsDone}/{s.total}</div>
                <div>Rev 1: {s.rev1Done}/{s.total}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Weak Topics Banner */}
      {weakTopics.length > 0 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
            <span>
              <strong className="text-red-600 dark:text-red-400">
                {weakTopics.length} Weak Topic{weakTopics.length > 1 ? "s" : ""} (Confidence 1–2):
              </strong>{" "}
              {weakTopics.map((w) => `${w.topic} (${w.confidence})`).join(", ")}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs shrink-0"
            onClick={() => setStatusFilter("LowConfidence")}
          >
            Filter Weak Topics
          </Button>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by topic, subtopic, or area..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-lg border border-border bg-card p-0.5">
            {["All", "Quant", "VARC", "DILR"].map((sec) => (
              <button
                key={sec}
                onClick={() => setSectionFilter(sec)}
                className={cn(
                  "px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                  sectionFilter === sec
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {sec}
              </button>
            ))}
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44"
          >
            <option value="All">All Status</option>
            <option value="Completed">Fully Completed</option>
            <option value="Pending">Pending Mastery</option>
            <option value="LowConfidence">Low Confidence (1–2)</option>
            <option value="RevisionPending">Revision Pending</option>
          </Select>
        </div>
      </div>

      {/* Interactive Topics Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 border-b border-border text-left">
              <tr>
                <th className="p-3 font-medium">Section / Area</th>
                <th className="p-3 font-medium min-w-[200px]">Topic & Subtopics</th>
                <th className="p-3 font-medium whitespace-nowrap">Plan Wk</th>
                <th className="p-3 font-medium text-center">Concept</th>
                <th className="p-3 font-medium text-center">Practice</th>
                <th className="p-3 font-medium text-center">PYQs</th>
                <th className="p-3 font-medium">Confidence (1–5)</th>
                <th className="p-3 font-medium text-center">Rev 1</th>
                <th className="p-3 font-medium text-center">Rev 2</th>
                <th className="p-3 font-medium min-w-[180px]">Personal Notes</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTopics.map((t) => {
                const isWeak = t.confidence !== null && t.confidence <= 2;
                const isMastered = isTopicFullyCompleted(t);
                return (
                  <tr
                    key={t.id}
                    className={cn(
                      "hover:bg-accent/40 transition-colors",
                      isWeak && "bg-red-500/5",
                      isMastered && !isWeak && "bg-emerald-500/5"
                    )}
                  >
                    <td className="p-3 whitespace-nowrap">
                      <Badge
                        variant={
                          t.section === "Quant"
                            ? "default"
                            : t.section === "VARC"
                            ? "warning"
                            : "success"
                        }
                      >
                        {t.section}
                      </Badge>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {t.area}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium flex items-center gap-1.5">
                        <span>{t.topic}</span>
                        {isWeak && (
                          <Badge variant="destructive">Weak</Badge>
                        )}
                        {isMastered && (
                          <Badge variant="success">Mastered</Badge>
                        )}
                      </div>
                      {t.subtopics && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {t.subtopics}
                        </p>
                      )}
                    </td>
                    <td className="p-3 font-mono whitespace-nowrap">
                      {t.planned_week || "—"}
                    </td>
                    <td className="p-3 text-center">
                      <Checkbox
                        checked={t.concept_completed}
                        onCheckedChange={(v) =>
                          void updateTopic(t.id, { concept_completed: Boolean(v) }, true)
                        }
                        aria-label={`${t.topic} concept completed`}
                      />
                    </td>
                    <td className="p-3 text-center">
                      <Checkbox
                        checked={t.practice_completed}
                        onCheckedChange={(v) =>
                          void updateTopic(t.id, { practice_completed: Boolean(v) }, true)
                        }
                        aria-label={`${t.topic} practice completed`}
                      />
                    </td>
                    <td className="p-3 text-center">
                      <Checkbox
                        checked={t.pyqs_completed}
                        onCheckedChange={(v) =>
                          void updateTopic(t.id, { pyqs_completed: Boolean(v) }, true)
                        }
                        aria-label={`${t.topic} PYQs completed`}
                      />
                    </td>
                    <td className="p-3">
                      <Select
                        value={t.confidence ? String(t.confidence) : ""}
                        onChange={(e) =>
                          void updateTopic(
                            t.id,
                            {
                              confidence: e.target.value
                                ? Number(e.target.value)
                                : null,
                            },
                            true
                          )
                        }
                        className={cn(
                          "h-8 text-xs w-40",
                          isWeak && "border-red-500/50 text-red-600 dark:text-red-400"
                        )}
                      >
                        <option value="">Not rated</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {CONFIDENCE_LABELS[n]}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="p-3 text-center">
                      <Checkbox
                        checked={t.revision_1_completed}
                        onCheckedChange={(v) =>
                          void updateTopic(
                            t.id,
                            { revision_1_completed: Boolean(v) },
                            true
                          )
                        }
                        aria-label={`${t.topic} revision 1 completed`}
                      />
                    </td>
                    <td className="p-3 text-center">
                      <Checkbox
                        checked={t.revision_2_completed}
                        onCheckedChange={(v) =>
                          void updateTopic(
                            t.id,
                            { revision_2_completed: Boolean(v) },
                            true
                          )
                        }
                        aria-label={`${t.topic} revision 2 completed`}
                      />
                    </td>
                    <td className="p-3">
                      <Input
                        defaultValue={t.personal_notes}
                        placeholder="Add note..."
                        className="h-8 text-xs"
                        onBlur={(e) => {
                          if (e.target.value !== t.personal_notes) {
                            void updateTopic(
                              t.id,
                              { personal_notes: e.target.value },
                              true
                            );
                          }
                        }}
                      />
                    </td>
                    <td className="p-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleteTarget(t)}
                        aria-label={`Delete ${t.topic}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {filteredTopics.length === 0 && (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-muted-foreground">
                    No topics match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Topic Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Custom Topic</DialogTitle>
            <DialogDescription>
              Add a custom sub-area or topic to your CAT syllabus tracker.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTopic} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Section</Label>
                <Select
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value as SectionType)}
                >
                  <option value="Quant">Quant</option>
                  <option value="VARC">VARC</option>
                  <option value="DILR">DILR</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Area</Label>
                <Input
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="e.g. Arithmetic"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Topic Name</Label>
              <Input
                required
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="e.g. Binomial Theorem"
              />
            </div>
            <div className="space-y-1">
              <Label>Subtopics</Label>
              <Input
                value={newSubtopics}
                onChange={(e) => setNewSubtopics(e.target.value)}
                placeholder="Key subtopics covered..."
              />
            </div>
            <div className="space-y-1">
              <Label>Planned Week</Label>
              <Input
                value={newPlanWeek}
                onChange={(e) => setNewPlanWeek(e.target.value)}
                placeholder="e.g. 15"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Add Topic</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title={`Delete topic "${deleteTarget?.topic}"?`}
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteTopic(deleteTarget.id);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}

export default function TopicTrackerPage() {
  return (
    <Suspense fallback={<div className="text-xs text-muted-foreground">Loading topic tracker...</div>}>
      <TopicTrackerContent />
    </Suspense>
  );
}
