"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Save } from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { addDaysISO, formatFullDate, todayISO } from "@/lib/utils";
import { MISTAKE_CATEGORIES } from "@/lib/workbook-data";
import type { MistakeCategory, MistakeSectionType } from "@/types/cat";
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

export default function MockAnalysisPage() {
  const params = useParams<{ id: string }>();
  const { dataset, updateMock, createMistake } = useCommandCenter();

  const mock = dataset?.mocks.find((m) => m.id === params.id) ?? null;

  const [form, setForm] = useState(() => ({
    varc_attempts: String(mock?.varc_attempts ?? 0),
    varc_score: String(mock?.varc_score ?? 0),
    dilr_attempts: String(mock?.dilr_attempts ?? 0),
    dilr_score: String(mock?.dilr_score ?? 0),
    qa_attempts: String(mock?.qa_attempts ?? 0),
    qa_score: String(mock?.qa_score ?? 0),
    percentile:
      mock && mock.percentile !== null ? String(mock.percentile) : "",
    analysis_completed: mock?.analysis_completed ?? false,
    biggest_lesson: mock?.biggest_lesson ?? "",
    wrong_questions: mock?.wrong_questions ?? "",
    skipped_questions: mock?.skipped_questions ?? "",
    time_consuming_questions: mock?.time_consuming_questions ?? "",
    section_performance_notes: mock?.section_performance_notes ?? "",
    time_management_issues: mock?.time_management_issues ?? "",
    set_selection_mistakes: mock?.set_selection_mistakes ?? "",
    key_lessons: mock?.key_lessons ?? "",
    action_points: mock?.action_points ?? "",
  }));

  const [mistakeModalOpen, setMistakeModalOpen] = useState(false);
  const [mSection, setMSection] = useState<MistakeSectionType>("QA");
  const [mTopic, setMTopic] = useState("");
  const [mRef, setMRef] = useState("");
  const [mType, setMType] = useState<MistakeCategory>("Concept gap");
  const [mWrong, setMWrong] = useState("");
  const [mRule, setMRule] = useState("");

  if (!dataset) return null;

  if (!mock) {
    return (
      <div className="space-y-4">
        <Link href="/mocks">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Mock Tracker
          </Button>
        </Link>
        <p className="text-sm text-muted-foreground">Mock test not found.</p>
      </div>
    );
  }

  const linkedMistakes = dataset.mistakes.filter(
    (m) => m.mock_test_id === mock.id || m.source === mock.mock_series
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!mock) return;
    await updateMock(mock.id, {
      varc_attempts: Number(form.varc_attempts) || 0,
      varc_score: Number(form.varc_score) || 0,
      dilr_attempts: Number(form.dilr_attempts) || 0,
      dilr_score: Number(form.dilr_score) || 0,
      qa_attempts: Number(form.qa_attempts) || 0,
      qa_score: Number(form.qa_score) || 0,
      percentile: form.percentile ? Number(form.percentile) : null,
      analysis_completed: form.analysis_completed,
      biggest_lesson: form.biggest_lesson,
      wrong_questions: form.wrong_questions,
      skipped_questions: form.skipped_questions,
      time_consuming_questions: form.time_consuming_questions,
      section_performance_notes: form.section_performance_notes,
      time_management_issues: form.time_management_issues,
      set_selection_mistakes: form.set_selection_mistakes,
      key_lessons: form.key_lessons,
      action_points: form.action_points,
    });
  }

  async function handleLogLinkedMistake(e: React.FormEvent) {
    e.preventDefault();
    if (!mock || !mTopic.trim()) return;
    const today = todayISO();
    await createMistake({
      mistake_date: today,
      source: mock.mock_series,
      section: mSection,
      topic: mTopic.trim(),
      question_ref: mRef.trim(),
      mistake_type: mType,
      what_went_wrong: mWrong.trim(),
      rule_for_next_time: mRule.trim(),
      revisit_date: addDaysISO(today, 7),
      resolved: false,
      repeat_count: 1,
      reattempt_count: 0,
      is_example: false,
      mock_test_id: mock.id,
    });
    setMTopic("");
    setMRef("");
    setMWrong("");
    setMRule("");
    setMistakeModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/mocks"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Mock Tests
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">
              Mock #{mock.mock_number}: {mock.mock_series}
            </h1>
            {mock.is_example && <Badge variant="warning">Workbook Example</Badge>}
            <Badge variant={form.analysis_completed ? "success" : "outline"}>
              {form.analysis_completed ? "Analysis Completed" : "Analysis Pending"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Taken on {formatFullDate(mock.mock_date)} · Total:{" "}
            {(Number(form.varc_score) || 0) +
              (Number(form.dilr_score) || 0) +
              (Number(form.qa_score) || 0)}{" "}
            marks ({(Number(form.varc_attempts) || 0) +
              (Number(form.dilr_attempts) || 0) +
              (Number(form.qa_attempts) || 0)}{" "}
            attempts)
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setMistakeModalOpen(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          Log Question to Mistake Log
        </Button>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Score Breakdown</CardTitle>
            <CardDescription>
              Edit section scores, attempts, percentile, and completion state
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="space-y-1">
              <Label>VARC Att</Label>
              <Input
                type="number"
                value={form.varc_attempts}
                onChange={(e) =>
                  setForm({ ...form, varc_attempts: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>VARC Score</Label>
              <Input
                type="number"
                step="0.5"
                value={form.varc_score}
                onChange={(e) => setForm({ ...form, varc_score: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>DILR Att</Label>
              <Input
                type="number"
                value={form.dilr_attempts}
                onChange={(e) =>
                  setForm({ ...form, dilr_attempts: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>DILR Score</Label>
              <Input
                type="number"
                step="0.5"
                value={form.dilr_score}
                onChange={(e) => setForm({ ...form, dilr_score: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>QA Att</Label>
              <Input
                type="number"
                value={form.qa_attempts}
                onChange={(e) =>
                  setForm({ ...form, qa_attempts: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>QA Score</Label>
              <Input
                type="number"
                step="0.5"
                value={form.qa_score}
                onChange={(e) => setForm({ ...form, qa_score: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Percentile</Label>
              <Input
                type="number"
                step="0.01"
                value={form.percentile}
                onChange={(e) => setForm({ ...form, percentile: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Deep Mock Analysis</CardTitle>
            <CardDescription>
              &ldquo;Your analysis should take longer than the mock itself.&rdquo;
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Biggest Lesson from This Mock</Label>
              <Input
                value={form.biggest_lesson}
                onChange={(e) =>
                  setForm({ ...form, biggest_lesson: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Questions I Got Wrong</Label>
                <Textarea
                  className="min-h-[110px]"
                  placeholder="List Q numbers, topics, and why wrong..."
                  value={form.wrong_questions}
                  onChange={(e) =>
                    setForm({ ...form, wrong_questions: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Questions I Skipped (Should Have Attempted)</Label>
                <Textarea
                  className="min-h-[110px]"
                  placeholder="Easy/sitters missed during paper..."
                  value={form.skipped_questions}
                  onChange={(e) =>
                    setForm({ ...form, skipped_questions: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Questions That Consumed Too Much Time</Label>
                <Textarea
                  className="min-h-[110px]"
                  placeholder="Ego questions or slow sets..."
                  value={form.time_consuming_questions}
                  onChange={(e) =>
                    setForm({ ...form, time_consuming_questions: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Section-Wise Performance Review</Label>
                <Textarea
                  placeholder="VARC accuracy, DILR attempts, QA round strategy..."
                  value={form.section_performance_notes}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      section_performance_notes: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Time Management Problems</Label>
                <Textarea
                  placeholder="Where did minutes leak?"
                  value={form.time_management_issues}
                  onChange={(e) =>
                    setForm({ ...form, time_management_issues: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Set Selection Mistakes (DILR / RC)</Label>
                <Textarea
                  placeholder="Did you scan 3 minutes before picking?"
                  value={form.set_selection_mistakes}
                  onChange={(e) =>
                    setForm({ ...form, set_selection_mistakes: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Key Lessons & Action Points for Next Mock</Label>
                <Textarea
                  placeholder="Concrete changes for the next mock..."
                  value={form.action_points}
                  onChange={(e) =>
                    setForm({ ...form, action_points: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="mock-analysis-done"
                  checked={form.analysis_completed}
                  onCheckedChange={(v) =>
                    setForm({ ...form, analysis_completed: Boolean(v) })
                  }
                />
                <Label htmlFor="mock-analysis-done">
                  Mark full mock analysis as completed
                </Label>
              </div>
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Mock Analysis
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Linked Mistakes */}
      <Card>
        <CardHeader>
          <CardTitle>Questions Logged from This Mock ({linkedMistakes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {linkedMistakes.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No questions logged from this mock yet. Use &ldquo;Log Question to Mistake Log&rdquo; above.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {linkedMistakes.map((m) => (
                <div key={m.id} className="p-3 text-xs flex justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{m.section}</Badge>
                      <span className="font-medium">{m.topic}</span>
                      <span>{m.question_ref}</span>
                      <Badge variant="destructive">{m.mistake_type}</Badge>
                    </div>
                    <p className="text-muted-foreground mt-1">{m.what_went_wrong}</p>
                  </div>
                  <Badge variant={m.resolved ? "success" : "warning"}>
                    {m.resolved ? "Re-solved" : `Revisit ${m.revisit_date}`}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={mistakeModalOpen} onOpenChange={setMistakeModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Mistake from {mock.mock_series}</DialogTitle>
            <DialogDescription>
              Automatically schedules a 7-day revisit in your Mistake Log.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogLinkedMistake} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Section</Label>
                <Select
                  value={mSection}
                  onChange={(e) =>
                    setMSection(e.target.value as MistakeSectionType)
                  }
                >
                  <option value="QA">QA</option>
                  <option value="VARC">VARC</option>
                  <option value="DILR">DILR</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Mistake Type</Label>
                <Select
                  value={mType}
                  onChange={(e) => setMType(e.target.value as MistakeCategory)}
                >
                  {MISTAKE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Topic</Label>
                <Input
                  required
                  value={mTopic}
                  onChange={(e) => setMTopic(e.target.value)}
                  placeholder="e.g. Time & Work"
                />
              </div>
              <div className="space-y-1">
                <Label>Question Ref</Label>
                <Input
                  value={mRef}
                  onChange={(e) => setMRef(e.target.value)}
                  placeholder="e.g. Q 12"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>What went wrong?</Label>
              <Textarea
                value={mWrong}
                onChange={(e) => setMWrong(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Rule for next time</Label>
              <Input
                value={mRule}
                onChange={(e) => setMRule(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMistakeModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Log Mistake</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
