"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  FileText,
  Library,
  Search,
  Target,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: GlobalSearchDialogProps) {
  const { dataset } = useCommandCenter();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    if (!dataset) return [];
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const items: Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      href: string;
      icon: React.ReactNode;
    }> = [];

    for (const t of dataset.topics) {
      if (
        t.topic.toLowerCase().includes(q) ||
        t.subtopics.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q)
      ) {
        items.push({
          id: `topic-${t.id}`,
          type: `Topic · ${t.section}`,
          title: t.topic,
          subtitle: `${t.area} · ${t.subtopics || "Planned W" + t.planned_week}`,
          href: `/topics?search=${encodeURIComponent(t.topic)}`,
          icon: <BookOpen className="h-4 w-4 text-primary" />,
        });
      }
    }

    for (const w of dataset.weeklyPlans) {
      if (
        w.quant_syllabus.toLowerCase().includes(q) ||
        w.varc_assignment.toLowerCase().includes(q) ||
        w.dilr_assignment.toLowerCase().includes(q) ||
        `week ${w.week_number}`.includes(q)
      ) {
        items.push({
          id: `week-${w.id}`,
          type: `Week ${w.week_number}`,
          title: w.quant_syllabus.slice(0, 70),
          subtitle: `${w.phase_name} · ${w.status}`,
          href: `/weekly-planner?week=${w.week_number}`,
          icon: <CalendarDays className="h-4 w-4 text-emerald-500" />,
        });
      }
    }

    for (const m of dataset.mistakes) {
      if (
        m.topic.toLowerCase().includes(q) ||
        m.what_went_wrong.toLowerCase().includes(q) ||
        m.source.toLowerCase().includes(q)
      ) {
        items.push({
          id: `mistake-${m.id}`,
          type: `Mistake · ${m.section}`,
          title: `${m.topic} (${m.mistake_type})`,
          subtitle: m.what_went_wrong || m.source,
          href: `/mistakes?search=${encodeURIComponent(m.topic)}`,
          icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
        });
      }
    }

    for (const mk of dataset.mocks) {
      if (
        mk.mock_series.toLowerCase().includes(q) ||
        mk.biggest_lesson.toLowerCase().includes(q)
      ) {
        items.push({
          id: `mock-${mk.id}`,
          type: "Mock Test",
          title: `Mock #${mk.mock_number} · ${mk.mock_series}`,
          subtitle: `Score: ${mk.total_score} · %ile: ${mk.percentile ?? "—"}`,
          href: `/mocks/${mk.id}`,
          icon: <Target className="h-4 w-4 text-sky-500" />,
        });
      }
    }

    for (const r of dataset.resources) {
      if (
        r.resource_name.toLowerCase().includes(q) ||
        r.recommended_usage.toLowerCase().includes(q)
      ) {
        items.push({
          id: `res-${r.id}`,
          type: `Resource · ${r.section}`,
          title: r.resource_name,
          subtitle: r.recommended_usage,
          href: `/resources?section=${encodeURIComponent(r.section)}`,
          icon: <Library className="h-4 w-4 text-violet-500" />,
        });
      }
    }

    for (const n of dataset.notes) {
      if (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      ) {
        items.push({
          id: `note-${n.id}`,
          type: `Note · ${n.category}`,
          title: n.title,
          subtitle: n.content.slice(0, 80),
          href: `/notes?id=${n.id}`,
          icon: <FileText className="h-4 w-4 text-zinc-500" />,
        });
      }
    }

    return items.slice(0, 18);
  }, [dataset, query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Global Search</DialogTitle>
          <DialogDescription>
            Search across topics, weeks, mocks, mistakes, resources, and notes.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center border-b border-border px-4 py-3">
          <Search className="mr-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, weeks, mocks, mistakes, notes, resources..."
            className="border-0 shadow-none focus-visible:ring-0 px-0 h-7"
          />
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              Type a keyword like <span className="font-medium">Percentages</span>,{" "}
              <span className="font-medium">SIMCAT</span>,{" "}
              <span className="font-medium">Euler</span>, or{" "}
              <span className="font-medium">Week 12</span>.
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              No matching records found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onOpenChange(false);
                    setQuery("");
                    router.push(item.href);
                  }}
                  className="w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent transition-colors cursor-pointer"
                >
                  <div className="mt-0.5">{item.icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {item.title}
                      </span>
                      <Badge variant="outline" className="shrink-0">
                        {item.type}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
