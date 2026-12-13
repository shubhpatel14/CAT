"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Clock,
  Flame,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import {
  getCurrentWeekNumber,
  getStudyStreak,
  getWeekLoggedHours,
} from "@/lib/calculations";
import { addDaysISO, cn } from "@/lib/utils";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function DailyLogPage() {
  const {
    dataset,
    today,
    updateSettings,
    upsertDailyLog,
    upsertChecklistItem,
    deleteChecklistItem,
    createRoutineBlock,
    deleteRoutineBlock,
  } = useCommandCenter();

  const [selectedDateOverride, setSelectedDateOverride] = useState<string | null>(null);
  const selectedDate = selectedDateOverride ?? today;

  const initialLog =
    dataset?.dailyLogs.find((l) => l.log_date === selectedDate) ?? null;
  const [quantHrs, setQuantHrs] = useState(() =>
    String(initialLog?.quant_hours ?? 0)
  );
  const [varcHrs, setVarcHrs] = useState(() =>
    String(initialLog?.varc_hours ?? 0)
  );
  const [dilrHrs, setDilrHrs] = useState(() =>
    String(initialLog?.dilr_hours ?? 0)
  );
  const [readingHrs, setReadingHrs] = useState(() =>
    String(initialLog?.reading_hours ?? 0)
  );
  const [revisionHrs, setRevisionHrs] = useState(() =>
    String(initialLog?.revision_hours ?? 0)
  );
  const [mockHrs, setMockHrs] = useState(() =>
    String(initialLog?.mock_hours ?? 0)
  );
  const [notes, setNotes] = useState(() => initialLog?.notes ?? "");

  // New checklist task
  const [newTask, setNewTask] = useState("");
  const [newTaskSection, setNewTaskSection] = useState("Quant");
  const [newTaskMins, setNewTaskMins] = useState("45");

  // New routine block
  const [blkTime, setBlkTime] = useState("");
  const [blkTask, setBlkTask] = useState("");
  const [blkSection, setBlkSection] = useState("Quant");
  const [blkMins, setBlkMins] = useState("45");

  function handleSelectDate(nextDate: string) {
    setSelectedDateOverride(nextDate);
    const found =
      dataset?.dailyLogs.find((l) => l.log_date === nextDate) ?? null;
    setQuantHrs(String(found?.quant_hours ?? 0));
    setVarcHrs(String(found?.varc_hours ?? 0));
    setDilrHrs(String(found?.dilr_hours ?? 0));
    setReadingHrs(String(found?.reading_hours ?? 0));
    setRevisionHrs(String(found?.revision_hours ?? 0));
    setMockHrs(String(found?.mock_hours ?? 0));
    setNotes(found?.notes ?? "");
  }

  if (!dataset) return null;

  const activeTemplate =
    dataset.routineTemplates.find(
      (t) => t.template_key === dataset.settings.selected_routine_key
    ) ?? dataset.routineTemplates[0];

  const activeBlocks = dataset.routineBlocks
    .filter((b) => b.template_id === activeTemplate?.id)
    .sort((a, b) => a.sort_order - b.sort_order);

  const dayChecklist = dataset.dailyChecklist.filter(
    (c) => c.log_date === selectedDate
  );

  const liveTotalHours = Number(
    (
      (Number(quantHrs) || 0) +
      (Number(varcHrs) || 0) +
      (Number(dilrHrs) || 0) +
      (Number(readingHrs) || 0) +
      (Number(revisionHrs) || 0) +
      (Number(mockHrs) || 0)
    ).toFixed(2)
  );

  const currentWeek = getCurrentWeekNumber(dataset.settings.prep_start_date, today);
  const weeklyHours = getWeekLoggedHours(
    dataset.dailyLogs,
    dataset.settings.prep_start_date,
    currentWeek
  );
  const streak = getStudyStreak(dataset.dailyLogs, today);

  // Last 35 days consistency grid
  const consistencyDays = Array.from({ length: 35 }, (_, i) => {
    const d = addDaysISO(today, -(34 - i));
    const log = dataset.dailyLogs.find((l) => l.log_date === d);
    return { date: d, hours: log ? Number(log.total_hours) : 0 };
  });

  async function handleSaveLog(e: React.FormEvent) {
    e.preventDefault();
    await upsertDailyLog({
      log_date: selectedDate,
      quant_hours: Number(quantHrs) || 0,
      varc_hours: Number(varcHrs) || 0,
      dilr_hours: Number(dilrHrs) || 0,
      reading_hours: Number(readingHrs) || 0,
      revision_hours: Number(revisionHrs) || 0,
      mock_hours: Number(mockHrs) || 0,
      notes,
    });
  }

  async function handleLoadTemplateToChecklist() {
    if (!activeBlocks.length) return;
    for (const blk of activeBlocks) {
      const exists = dayChecklist.some(
        (c) => c.task_title === blk.task_title
      );
      if (!exists) {
        await upsertChecklistItem({
          log_date: selectedDate,
          task_title: `${blk.time_slot}: ${blk.task_title}`,
          section: blk.section,
          planned_minutes: blk.planned_minutes,
          actual_minutes: 0,
          completed: false,
          sort_order: blk.sort_order,
        });
      }
    }
    toast.success(`Loaded "${activeTemplate.name}" into checklist`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Daily Study Log & Routine Planner
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Track daily study hours across sections, customize the 3 workbook routines, and monitor study consistency.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Label htmlFor="log-date" className="text-xs">
            Date:
          </Label>
          <Input
            id="log-date"
            type="date"
            className="w-40"
            value={selectedDate}
            onChange={(e) => handleSelectDate(e.target.value)}
          />
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Selected Day Hours</p>
            <p className="text-2xl font-bold font-mono mt-1">
              {liveTotalHours} hrs
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">
              Current Week (W{currentWeek}) Hours
            </p>
            <p className="text-2xl font-bold font-mono mt-1">
              {weeklyHours.toFixed(1)} hrs
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Active Study Streak</p>
            <p className="text-2xl font-bold font-mono mt-1 flex items-center gap-1.5">
              <Flame className="h-5 w-5 text-amber-500" />
              {streak} days
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Study Log Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Daily Study Hours Log ({selectedDate})
            </CardTitle>
            <CardDescription>
              Automatically updates weekly totals, monthly days studied, and dashboard analytics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveLog} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Quant Practice (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={quantHrs}
                    onChange={(e) => setQuantHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>VARC Practice (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={varcHrs}
                    onChange={(e) => setVarcHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>DILR Practice (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={dilrHrs}
                    onChange={(e) => setDilrHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Reading Time (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={readingHrs}
                    onChange={(e) => setReadingHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Revision Time (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={revisionHrs}
                    onChange={(e) => setRevisionHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Mock / Analysis (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={mockHrs}
                    onChange={(e) => setMockHrs(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Daily Reflection / Notes</Label>
                <Textarea
                  placeholder="Topics covered, RC passages read, DILR sets solved..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-mono text-muted-foreground">
                  Calculated Total: <strong>{liveTotalHours} hrs</strong>
                </span>
                <Button type="submit">
                  <Save className="h-3.5 w-3.5" />
                  Save Daily Log
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Daily Checklist */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-emerald-500" />
                Daily Checklist ({selectedDate})
              </CardTitle>
              <CardDescription>
                Track planned vs actual minutes per task
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={() => void handleLoadTemplateToChecklist()}
            >
              Load Active Routine
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newTask.trim()) return;
                await upsertChecklistItem({
                  log_date: selectedDate,
                  task_title: newTask.trim(),
                  section: newTaskSection,
                  planned_minutes: Number(newTaskMins) || 45,
                  actual_minutes: 0,
                  completed: false,
                });
                setNewTask("");
              }}
              className="flex flex-wrap gap-2"
            >
              <Input
                placeholder="Add daily task..."
                className="flex-1 min-w-[160px]"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
              />
              <Select
                value={newTaskSection}
                onChange={(e) => setNewTaskSection(e.target.value)}
                className="w-24"
              >
                <option value="Quant">Quant</option>
                <option value="VARC">VARC</option>
                <option value="DILR">DILR</option>
                <option value="Revision">Revision</option>
                <option value="Mock">Mock</option>
              </Select>
              <Input
                type="number"
                className="w-20"
                placeholder="Min"
                value={newTaskMins}
                onChange={(e) => setNewTaskMins(e.target.value)}
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </form>

            {dayChecklist.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-lg">
                No checklist items for {selectedDate}. Click &ldquo;Load Active Routine&rdquo; or add a custom task.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-lg border border-border">
                {dayChecklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Checkbox
                        checked={item.completed}
                        onCheckedChange={(v) =>
                          void upsertChecklistItem({
                            ...item,
                            completed: Boolean(v),
                            actual_minutes: v
                              ? item.actual_minutes || item.planned_minutes
                              : item.actual_minutes,
                          })
                        }
                      />
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "font-medium truncate",
                            item.completed && "line-through text-muted-foreground"
                          )}
                        >
                          {item.task_title}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {item.section} · Planned {item.planned_minutes}m
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Input
                        type="number"
                        className="h-7 w-16 text-xs font-mono"
                        title="Actual minutes"
                        defaultValue={item.actual_minutes}
                        onBlur={(e) =>
                          void upsertChecklistItem({
                            ...item,
                            actual_minutes: Number(e.target.value) || 0,
                          })
                        }
                      />
                      <span className="text-[10px] text-muted-foreground">m</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => void deleteChecklistItem(item.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3 Original Daily Routine Templates */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Daily Routine Templates</CardTitle>
              <CardDescription>
                Templates from the workbook — shift the times, keep the blocks
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {dataset.routineTemplates.map((tpl) => (
                <Button
                  key={tpl.id}
                  size="sm"
                  variant={
                    tpl.template_key === activeTemplate?.template_key
                      ? "default"
                      : "outline"
                  }
                  className="text-xs"
                  onClick={() =>
                    void updateSettings({
                      selected_routine_key: tpl.template_key,
                    })
                  }
                >
                  {tpl.name} ({tpl.target_summary})
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-border rounded-lg border border-border">
            {activeBlocks.map((b) => (
              <div
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono w-28 justify-center">
                    {b.time_slot}
                  </Badge>
                  <span className="font-medium">{b.task_title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{b.section}</Badge>
                  <span className="text-muted-foreground font-mono">
                    {b.planned_minutes}m
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => void deleteRoutineBlock(b.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Add custom block to active template */}
          {activeTemplate && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!blkTime.trim() || !blkTask.trim()) return;
                await createRoutineBlock({
                  template_id: activeTemplate.id,
                  time_slot: blkTime.trim(),
                  task_title: blkTask.trim(),
                  section: blkSection,
                  planned_minutes: Number(blkMins) || 45,
                  sort_order: activeBlocks.length + 1,
                });
                setBlkTime("");
                setBlkTask("");
              }}
              className="flex flex-wrap gap-2 pt-1"
            >
              <Input
                placeholder="Time (e.g. 7:00–7:45)"
                className="w-40"
                value={blkTime}
                onChange={(e) => setBlkTime(e.target.value)}
              />
              <Input
                placeholder="Custom routine block task..."
                className="flex-1 min-w-[200px]"
                value={blkTask}
                onChange={(e) => setBlkTask(e.target.value)}
              />
              <Select
                value={blkSection}
                onChange={(e) => setBlkSection(e.target.value)}
                className="w-28"
              >
                <option value="Quant">Quant</option>
                <option value="VARC">VARC</option>
                <option value="DILR">DILR</option>
                <option value="Revision">Revision</option>
                <option value="General">General</option>
              </Select>
              <Input
                type="number"
                className="w-20"
                value={blkMins}
                onChange={(e) => setBlkMins(e.target.value)}
              />
              <Button type="submit" size="sm" variant="outline">
                Add Block
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Consistency Calendar Strip (Last 35 Days) */}
      <Card>
        <CardHeader>
          <CardTitle>35-Day Study Consistency View</CardTitle>
          <CardDescription>
            Click any day to inspect or edit its study log
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {consistencyDays.map((d) => {
              const level =
                d.hours === 0
                  ? "bg-muted/50 text-muted-foreground"
                  : d.hours < 2
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : d.hours < 4
                  ? "bg-emerald-500/45 text-emerald-950 dark:text-emerald-100"
                  : "bg-emerald-600 text-white";
              return (
                <button
                  key={d.date}
                  onClick={() => handleSelectDate(d.date)}
                  className={cn(
                    "rounded-lg border border-border p-2 text-left transition-all hover:ring-1 hover:ring-primary cursor-pointer",
                    level,
                    selectedDate === d.date && "ring-2 ring-primary"
                  )}
                >
                  <div className="text-[10px] font-mono opacity-80">
                    {d.date.slice(5)}
                  </div>
                  <div className="text-xs font-semibold font-mono mt-0.5">
                    {d.hours > 0 ? `${d.hours}h` : "—"}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
