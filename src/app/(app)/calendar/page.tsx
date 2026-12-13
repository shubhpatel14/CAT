"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { cn, formatFullDate } from "@/lib/utils";
import type { CalendarEventType } from "@/types/cat";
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
import { toast } from "sonner";

const EVENT_COLORS: Record<CalendarEventType, string> = {
  study_task: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  mock_test: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  topic_test: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  revision: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  milestone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
};

export default function CalendarPage() {
  const {
    dataset,
    today,
    createCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
  } = useCommandCenter();

  const [yearOverride, setYearOverride] = useState<number | null>(null);
  const [monthOverride, setMonthOverride] = useState<number | null>(null);
  const [selectedDateOverride, setSelectedDateOverride] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const year = yearOverride ?? Number(today.slice(0, 4));
  const month = monthOverride ?? Number(today.slice(5, 7)) - 1;
  const selectedDate = selectedDateOverride ?? today;

  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState<CalendarEventType>("study_task");
  const [section, setSection] = useState("Quant");
  const [notes, setNotes] = useState("");

  const monthDays = useMemo(() => {
    const first = new Date(Date.UTC(year, month, 1));
    const startWeekday = first.getUTCDay(); // 0=Sun
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [year, month]);

  if (!dataset) return null;

  const monthLabel = new Date(Date.UTC(year, month, 1)).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric", timeZone: "UTC" }
  );

  function prevMonth() {
    if (month === 0) {
      setMonthOverride(11);
      setYearOverride(year - 1);
    } else {
      setMonthOverride(month - 1);
    }
  }

  function nextMonth() {
    if (month === 11) {
      setMonthOverride(0);
      setYearOverride(year + 1);
    } else {
      setMonthOverride(month + 1);
    }
  }

  function getDayItems(iso: string) {
    if (!dataset) return { events: [], studyHours: 0, mistakesDue: [], mocksTaken: [] };
    const events = dataset.calendarEvents.filter((e) => e.event_date === iso);
    const log = dataset.dailyLogs.find((l) => l.log_date === iso);
    const mistakesDue = dataset.mistakes.filter(
      (m) => !m.is_example && !m.resolved && m.revisit_date === iso
    );
    const mocksTaken = dataset.mocks.filter(
      (m) => !m.is_example && m.mock_date === iso
    );
    return {
      events,
      studyHours: log ? Number(log.total_hours) : 0,
      mistakesDue,
      mocksTaken,
    };
  }

  const selectedDayDetails = getDayItems(selectedDate);

  async function handleAddEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Event title is required");
      return;
    }
    await createCalendarEvent({
      event_date: selectedDate,
      title: title.trim(),
      event_type: eventType,
      section,
      notes: notes.trim(),
      completed: false,
    });
    setTitle("");
    setNotes("");
    setAddOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Preparation Calendar
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Daily study hours, weekly milestones, mocks, topic tests, and revision schedules in one monthly grid.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[140px] text-center text-sm font-semibold">
            {monthLabel}
          </span>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add to {selectedDate.slice(5)}
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-[11px]">
        <Badge className={EVENT_COLORS.study_task}>Study Task</Badge>
        <Badge className={EVENT_COLORS.mock_test}>Mock Test</Badge>
        <Badge className={EVENT_COLORS.topic_test}>Topic Test</Badge>
        <Badge className={EVENT_COLORS.revision}>Revision</Badge>
        <Badge className={EVENT_COLORS.milestone}>Weekly Milestone</Badge>
        <Badge variant="success">Logged Study Hours</Badge>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Monthly Grid */}
        <Card className="xl:col-span-3 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border bg-muted/50 text-center text-xs font-medium py-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-border">
            {monthDays.map((cell, idx) => {
              if (!cell.iso) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[96px] bg-muted/20"
                  />
                );
              }
              const items = getDayItems(cell.iso);
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === today;
              const isExamDay = cell.iso === dataset.settings.exam_date;
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedDateOverride(cell.iso!)}
                  className={cn(
                    "min-h-[96px] p-1.5 text-left align-top flex flex-col gap-1 hover:bg-accent/40 transition-colors cursor-pointer",
                    isSelected && "bg-primary/5 ring-2 ring-inset ring-primary",
                    isExamDay && "bg-red-500/10"
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={cn(
                        "text-xs font-mono font-medium px-1.5 py-0.5 rounded",
                        isToday && "bg-primary text-primary-foreground"
                      )}
                    >
                      {cell.day}
                    </span>
                    {items.studyHours > 0 && (
                      <span className="text-[10px] font-mono rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1">
                        {items.studyHours}h
                      </span>
                    )}
                  </div>

                  {isExamDay && (
                    <div className="text-[10px] font-bold text-red-600 dark:text-red-400 truncate">
                      CAT 2027 EXAM
                    </div>
                  )}

                  {items.events.slice(0, 2).map((ev) => (
                    <div
                      key={ev.id}
                      className={cn(
                        "text-[10px] px-1 py-0.5 rounded border truncate w-full",
                        EVENT_COLORS[ev.event_type],
                        ev.completed && "line-through opacity-60"
                      )}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {items.mistakesDue.length > 0 && (
                    <div className="text-[10px] px-1 py-0.5 rounded bg-red-500/10 text-red-600 dark:text-red-400 truncate w-full">
                      {items.mistakesDue.length} mistake revisit
                    </div>
                  )}
                  {items.events.length > 2 && (
                    <span className="text-[10px] text-muted-foreground">
                      +{items.events.length - 2} more
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected Date Inspector */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {formatFullDate(selectedDate)}
            </CardTitle>
            <CardDescription>
              Logged study: {selectedDayDetails.studyHours} hrs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              size="sm"
              className="w-full"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule Task / Revision
            </Button>

            {selectedDayDetails.events.length === 0 &&
            selectedDayDetails.mistakesDue.length === 0 &&
            selectedDayDetails.mocksTaken.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No scheduled events on this date.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedDayDetails.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-lg border border-border p-2.5 text-xs space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={ev.completed}
                          onCheckedChange={(v) =>
                            void updateCalendarEvent(ev.id, {
                              completed: Boolean(v),
                            })
                          }
                        />
                        <div>
                          <p
                            className={cn(
                              "font-medium",
                              ev.completed && "line-through text-muted-foreground"
                            )}
                          >
                            {ev.title}
                          </p>
                          <Badge
                            className={cn("mt-1", EVENT_COLORS[ev.event_type])}
                          >
                            {ev.event_type.replace("_", " ")}
                          </Badge>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                        onClick={() => void deleteCalendarEvent(ev.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    {ev.notes && (
                      <p className="text-[11px] text-muted-foreground pl-6">
                        {ev.notes}
                      </p>
                    )}
                  </div>
                ))}

                {selectedDayDetails.mistakesDue.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-red-500/30 bg-red-500/5 p-2.5 text-xs"
                  >
                    <Badge variant="destructive">Mistake Revisit</Badge>
                    <p className="font-medium mt-1">
                      {m.topic} ({m.question_ref})
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Calendar Activity</DialogTitle>
            <DialogDescription>
              Schedule on {formatFullDate(selectedDate)}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddEvent} className="space-y-3">
            <div className="space-y-1">
              <Label>Title</Label>
              <Input
                required
                placeholder="e.g. Revise Geometry Circles + 20 PYQs"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Activity Type</Label>
                <Select
                  value={eventType}
                  onChange={(e) =>
                    setEventType(e.target.value as CalendarEventType)
                  }
                >
                  <option value="study_task">Study Task</option>
                  <option value="revision">Revision</option>
                  <option value="topic_test">Topic Test</option>
                  <option value="mock_test">Mock Test</option>
                  <option value="milestone">Milestone</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Section</Label>
                <Select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                >
                  <option value="Quant">Quant</option>
                  <option value="VARC">VARC</option>
                  <option value="DILR">DILR</option>
                  <option value="General">General</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional details..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Add to Calendar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
