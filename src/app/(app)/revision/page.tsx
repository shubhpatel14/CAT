"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { getRealMistakes, isTopicSyllabusLearned } from "@/lib/calculations";
import { formatShortDate } from "@/lib/utils";
import type { TopicItem } from "@/types/cat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export default function RevisionCenterPage() {
  const {
    dataset,
    today,
    updateTopic,
    updateMistake,
    createCalendarEvent,
  } = useCommandCenter();

  const [sectionFilter, setSectionFilter] = useState("All");

  const views = useMemo(() => {
    if (!dataset) return null;
    const topics = dataset.topics.filter(
      (t) => sectionFilter === "All" || t.section === sectionFilter
    );
    const awaitingRev1 = topics.filter((t) => !t.revision_1_completed);
    const awaitingRev2 = topics.filter(
      (t) => t.revision_1_completed && !t.revision_2_completed
    );
    const lowConfidence = topics.filter(
      (t) => t.confidence !== null && t.confidence <= 2
    );
    const incorrectQuestions = getRealMistakes(dataset.mistakes).filter(
      (m) => !m.resolved
    );
    const overdueTopics = topics.filter(
      (t) =>
        (!t.revision_1_completed &&
          t.revision_1_due_date &&
          t.revision_1_due_date <= today) ||
        (!t.revision_2_completed &&
          t.revision_2_due_date &&
          t.revision_2_due_date <= today)
    );
    const overdueMistakes = incorrectQuestions.filter(
      (m) => m.revisit_date <= today
    );

    return {
      awaitingRev1,
      awaitingRev2,
      lowConfidence,
      incorrectQuestions,
      overdueTopics,
      overdueMistakes,
    };
  }, [dataset, sectionFilter, today]);

  if (!dataset || !views) return null;

  async function scheduleTopicRevision(
    topic: TopicItem,
    round: 1 | 2,
    date: string
  ) {
    if (!date) return;
    if (round === 1) {
      await updateTopic(topic.id, { revision_1_due_date: date });
    } else {
      await updateTopic(topic.id, { revision_2_due_date: date });
    }
    await createCalendarEvent({
      event_date: date,
      title: `Rev ${round}: ${topic.topic} (${topic.section})`,
      event_type: "revision",
      section: topic.section,
      notes: `Scheduled from Revision Center`,
      completed: false,
    });
    toast.success(`Revision ${round} scheduled for ${formatShortDate(date)}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Revision Center
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Schedule revision dates, track weak topics, and resolve incorrect questions. Revisions are only marked complete when you check them off manually.
          </p>
        </div>

        <div className="flex rounded-lg border border-border bg-card p-0.5 self-start">
          {["All", "Quant", "VARC", "DILR"].map((sec) => (
            <button
              key={sec}
              onClick={() => setSectionFilter(sec)}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                sectionFilter === sec
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {sec}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Awaiting Rev 1</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {views.awaitingRev1.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Awaiting Rev 2</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {views.awaitingRev2.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Low Confidence (≤2)</p>
            <p className="text-2xl font-bold font-mono mt-1 text-red-600 dark:text-red-400">
              {views.lowConfidence.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Unresolved Mistakes</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {views.incorrectQuestions.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] text-muted-foreground">Overdue Revisions</p>
            <p className="text-2xl font-bold font-mono mt-1 text-amber-600 dark:text-amber-400">
              {views.overdueTopics.length + views.overdueMistakes.length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overdue">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="overdue">
            Overdue ({views.overdueTopics.length + views.overdueMistakes.length})
          </TabsTrigger>
          <TabsTrigger value="rev1">
            Awaiting 1st Revision ({views.awaitingRev1.length})
          </TabsTrigger>
          <TabsTrigger value="rev2">
            Awaiting 2nd Revision ({views.awaitingRev2.length})
          </TabsTrigger>
          <TabsTrigger value="weak">
            Low Confidence ({views.lowConfidence.length})
          </TabsTrigger>
          <TabsTrigger value="mistakes">
            Incorrect Questions ({views.incorrectQuestions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overdue">
          <Card>
            <CardHeader>
              <CardTitle>Overdue Revision Tasks</CardTitle>
              <CardDescription>
                Topics and mistake-log entries whose scheduled revision date is today or earlier
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {views.overdueTopics.length === 0 &&
              views.overdueMistakes.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  No overdue revision tasks! Use the tabs to schedule upcoming Revision 1 or Revision 2 dates.
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border">
                  {views.overdueTopics.map((t) => {
                    const round = !t.revision_1_completed ? 1 : 2;
                    return (
                      <div
                        key={t.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{t.section}</Badge>
                            <span className="font-medium">{t.topic}</span>
                            <Badge variant="warning">Rev {round} Due</Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Scheduled:{" "}
                            {formatShortDate(
                              (round === 1
                                ? t.revision_1_due_date
                                : t.revision_2_due_date) || ""
                            )}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() =>
                            void updateTopic(
                              t.id,
                              round === 1
                                ? { revision_1_completed: true }
                                : { revision_2_completed: true }
                            )
                          }
                        >
                          Mark Rev {round} Done
                        </Button>
                      </div>
                    );
                  })}

                  {views.overdueMistakes.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{m.section}</Badge>
                          <span className="font-medium">
                            {m.topic} · {m.question_ref}
                          </span>
                          <Badge variant="destructive">{m.mistake_type}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Due {formatShortDate(m.revisit_date)} ·{" "}
                          {m.rule_for_next_time || m.what_went_wrong}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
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
        </TabsContent>

        <TabsContent value="rev1">
          <Card>
            <CardHeader>
              <CardTitle>Topics Awaiting First Revision</CardTitle>
              <CardDescription>
                Schedule a reminder date or mark Revision 1 complete once you have revised concepts & wrong questions
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {views.awaitingRev1.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{t.section}</Badge>
                      <span className="font-medium">{t.topic}</span>
                      {isTopicSyllabusLearned(t) && (
                        <Badge variant="success">Ready for Rev 1</Badge>
                      )}
                      {t.confidence !== null && t.confidence <= 2 && (
                        <Badge variant="destructive">Conf: {t.confidence}/5</Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {t.area} · {t.subtopics || `Planned W${t.planned_week}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <CalendarPlus className="h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        type="date"
                        className="h-8 w-36 text-xs"
                        value={t.revision_1_due_date || ""}
                        onChange={(e) =>
                          void scheduleTopicRevision(t, 1, e.target.value)
                        }
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() =>
                        void updateTopic(t.id, { revision_1_completed: true })
                      }
                    >
                      <RotateCcw className="h-3 w-3" />
                      Complete Rev 1
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rev2">
          <Card>
            <CardHeader>
              <CardTitle>Topics Awaiting Second Revision</CardTitle>
              <CardDescription>
                Topics with Revision 1 completed, ready for high-speed Phase 4 revision
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {views.awaitingRev2.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  Complete Revision 1 on topics first to queue them for Revision 2.
                </p>
              ) : (
                views.awaitingRev2.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{t.section}</Badge>
                        <span className="font-medium">{t.topic}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {t.area}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="date"
                        className="h-8 w-36 text-xs"
                        value={t.revision_2_due_date || ""}
                        onChange={(e) =>
                          void scheduleTopicRevision(t, 2, e.target.value)
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() =>
                          void updateTopic(t.id, { revision_2_completed: true })
                        }
                      >
                        Complete Rev 2
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="weak">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                Low Confidence Topics (Rating 1–2)
              </CardTitle>
              <CardDescription>
                Revise these first in Phase 3 before taking heavy mock loads
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {views.lowConfidence.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  No topics currently rated 1 or 2. Rate your confidence in Topic Tracker as you study.
                </p>
              ) : (
                views.lowConfidence.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{t.section}</Badge>
                        <span className="font-medium">{t.topic}</span>
                        <Badge variant="destructive">
                          Confidence {t.confidence}/5
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {t.subtopics}
                      </p>
                    </div>
                    <Input
                      type="date"
                      className="h-8 w-36 text-xs"
                      value={t.revision_1_due_date || ""}
                      onChange={(e) =>
                        void scheduleTopicRevision(t, 1, e.target.value)
                      }
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mistakes">
          <Card>
            <CardHeader>
              <CardTitle>Previously Incorrect Questions</CardTitle>
              <CardDescription>
                All unresolved questions from your Mistake Log
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {views.incorrectQuestions.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  No unresolved mistake-log entries.
                </p>
              ) : (
                views.incorrectQuestions.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{m.section}</Badge>
                        <span className="font-medium">
                          {m.topic} ({m.source} {m.question_ref})
                        </span>
                        <Badge variant="destructive">{m.mistake_type}</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Revisit {formatShortDate(m.revisit_date)} ·{" "}
                        {m.rule_for_next_time || m.what_went_wrong}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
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
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
